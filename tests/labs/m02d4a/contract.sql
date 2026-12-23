-- DISPOSABLE POSTGRESQL LAB ONLY. NOT A SUPABASE MIGRATION.
-- Run only via tests/m02d4a-postgres-contract.js in its newly initialized cluster.
BEGIN;
CREATE ROLE hs_writer NOLOGIN;
CREATE ROLE hs_a NOLOGIN;
CREATE ROLE hs_b NOLOGIN;
CREATE ROLE hs_a_legacy NOLOGIN;
CREATE ROLE hs_no_identity NOLOGIN;
CREATE SCHEMA hs_lab;
REVOKE ALL ON SCHEMA hs_lab FROM PUBLIC;
GRANT USAGE ON SCHEMA hs_lab TO hs_writer,hs_a,hs_b,hs_a_legacy,hs_no_identity;
CREATE FUNCTION hs_lab.owner_id() RETURNS text LANGUAGE sql STABLE SECURITY INVOKER
SET search_path=pg_catalog AS $$
 SELECT CASE session_user WHEN 'hs_a' THEN 'synthetic-a' WHEN 'hs_a_legacy' THEN 'synthetic-a' WHEN 'hs_b' THEN 'synthetic-b' ELSE NULL END
$$;
REVOKE ALL ON FUNCTION hs_lab.owner_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION hs_lab.owner_id() TO hs_writer,hs_a,hs_b,hs_a_legacy,hs_no_identity;
CREATE TABLE hs_lab.reading_logs(
 owner_hash text NOT NULL,
 book_slug text NOT NULL,
 chapter integer NOT NULL,
 revision bigint NOT NULL CHECK(revision>0),
 tombstone boolean NOT NULL DEFAULT false,
 payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
 PRIMARY KEY(owner_hash,book_slug,chapter),
 CHECK(chapter BETWEEN 1 AND CASE book_slug WHEN 'flight-of-the-eisenstein' THEN 17 WHEN 'fulgrim' THEN 25 WHEN 'descent-of-angels' THEN 25 WHEN 'legion' THEN 26 ELSE 0 END)
);
CREATE TABLE hs_lab.receipts(
 owner_hash text NOT NULL,
 operation_id text NOT NULL,
 intent jsonb NOT NULL,
 response jsonb NOT NULL,
 PRIMARY KEY(owner_hash,operation_id)
);
ALTER TABLE hs_lab.reading_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE hs_lab.receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY log_read ON hs_lab.reading_logs FOR SELECT TO hs_a,hs_b,hs_a_legacy,hs_no_identity,hs_writer USING(owner_hash=hs_lab.owner_id());
CREATE POLICY log_insert ON hs_lab.reading_logs FOR INSERT TO hs_writer WITH CHECK(owner_hash=hs_lab.owner_id());
CREATE POLICY log_update ON hs_lab.reading_logs FOR UPDATE TO hs_writer USING(owner_hash=hs_lab.owner_id()) WITH CHECK(owner_hash=hs_lab.owner_id());
CREATE POLICY receipt_read ON hs_lab.receipts FOR SELECT TO hs_a,hs_b,hs_writer,hs_no_identity USING(owner_hash=hs_lab.owner_id());
CREATE POLICY receipt_insert ON hs_lab.receipts FOR INSERT TO hs_writer WITH CHECK(owner_hash=hs_lab.owner_id());
GRANT SELECT ON hs_lab.reading_logs TO hs_a,hs_b,hs_a_legacy,hs_no_identity,hs_writer;
GRANT SELECT ON hs_lab.receipts TO hs_a,hs_b,hs_no_identity,hs_writer;
GRANT INSERT,UPDATE ON hs_lab.reading_logs TO hs_writer;
GRANT INSERT ON hs_lab.receipts TO hs_writer;
-- The definer is a restricted non-owner role, subject to RLS; this is NOT production auth.
CREATE FUNCTION hs_lab.apply_operation(p_book text,p_chapter integer,p_expected bigint,p_operation text,p_action text,p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 o text:=hs_lab.owner_id();
 intent_value jsonb;
 prior hs_lab.receipts%ROWTYPE;
 result_row hs_lab.reading_logs%ROWTYPE;
 response_value jsonb;
BEGIN
 IF o IS NULL THEN RAISE EXCEPTION 'identity required' USING ERRCODE='42501'; END IF;
 IF p_operation IS NULL OR p_operation !~ '^[a-zA-Z0-9_-]{1,100}$'
    OR p_action IS NULL OR p_action NOT IN ('save','reopen','complete')
    OR p_book IS NULL OR p_chapter IS NULL OR (p_chapter NOT BETWEEN 1 AND (CASE p_book WHEN 'flight-of-the-eisenstein' THEN 17 WHEN 'fulgrim' THEN 25 WHEN 'descent-of-angels' THEN 25 WHEN 'legion' THEN 26 ELSE 0 END))
    OR p_expected IS NOT NULL AND p_expected<1
    OR p_payload IS NULL OR jsonb_typeof(p_payload)<>'object' OR octet_length(p_payload::text)>100000
    OR (p_action='reopen' AND p_payload<>'{}'::jsonb)
 THEN RAISE EXCEPTION 'invalid operation' USING ERRCODE='22023'; END IF;
 intent_value:=jsonb_build_object('book',p_book,'chapter',p_chapter,'expected',p_expected,'action',p_action,'payload',p_payload);
 -- Serialize the same operation ID across sessions, including before a receipt exists.
 PERFORM pg_advisory_xact_lock(hashtextextended(o||':'||p_operation,0));
 SELECT * INTO prior FROM hs_lab.receipts WHERE owner_hash=o AND operation_id=p_operation;
 IF FOUND THEN
  IF prior.intent<>intent_value THEN RETURN jsonb_build_object('status','operation-id-conflict'); END IF;
  RETURN prior.response;
 END IF;
 IF p_expected IS NULL THEN
  IF p_action<>'save' THEN RETURN jsonb_build_object('status','conflict'); END IF;
  INSERT INTO hs_lab.reading_logs(owner_hash,book_slug,chapter,revision,tombstone,payload)
    VALUES(o,p_book,p_chapter,1,false,p_payload) ON CONFLICT DO NOTHING RETURNING * INTO result_row;
 ELSE
  UPDATE hs_lab.reading_logs SET revision=revision+1,
   tombstone=(p_action='reopen'),
   payload=CASE WHEN p_action='reopen' THEN payload ELSE p_payload END
   WHERE owner_hash=o AND book_slug=p_book AND chapter=p_chapter AND revision=p_expected
     AND ((p_action IN ('save','reopen') AND NOT tombstone) OR (p_action='complete' AND tombstone))
   RETURNING * INTO result_row;
 END IF;
 IF NOT FOUND THEN RETURN jsonb_build_object('status','conflict'); END IF;
 response_value:=jsonb_build_object('status','confirmed','operationId',p_operation,'row',to_jsonb(result_row));
 INSERT INTO hs_lab.receipts(owner_hash,operation_id,intent,response) VALUES(o,p_operation,intent_value,response_value);
 RETURN response_value;
END;
$$;
ALTER FUNCTION hs_lab.apply_operation(text,integer,bigint,text,text,jsonb) OWNER TO hs_writer;
REVOKE ALL ON FUNCTION hs_lab.apply_operation(text,integer,bigint,text,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION hs_lab.apply_operation(text,integer,bigint,text,text,jsonb) TO hs_a,hs_b,hs_no_identity;
COMMIT;
