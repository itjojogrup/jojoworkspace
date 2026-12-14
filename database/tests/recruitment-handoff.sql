-- Synthetic records and updates are confined to this subtransaction.
DO $test$
DECLARE
 k integer := 19314520;
 problem text;
BEGIN
 BEGIN
  INSERT INTO jojo_recruitment_dev.recruiters(id,email,password_hash,active)
   VALUES(k,'handoff@example.invalid','disabled',0);
  INSERT INTO jojo_recruitment_dev.jobs(id,title,brand,location,employment,description,created_by)
   VALUES(k,'QA','QA','QA','PKWT','Test',k);
  INSERT INTO jojo_recruitment_dev.applications(id,job_id,full_name,email,phone,cv_key,cv_status,stage)
   VALUES(k,k,'QA','candidate@example.invalid','000','test','CLEAN','Hired'),
         (k+1,k,'QA2','candidate2@example.invalid','000','test2','CLEAN','Hired');
  INSERT INTO jojo_recruitment_dev.employment_offers(application_id,recruiter_id,salary,placement,contract_type,start_date,status)
   VALUES(k,k,1,'QA','PKWT',current_date,'Accepted');
  INSERT INTO jojo_recruitment_dev.onboarding_transfers(id,application_id,state,verified_by)
   VALUES(k,k,'PENDING',k);
  INSERT INTO jojo_workspace_dev.roles(id,name) VALUES(k,'QA handoff');
  INSERT INTO jojo_workspace_dev.users(id,role_id,name,email,password_hash,is_active)
   VALUES(k,k,'QA','hr-qa@example.invalid','disabled',0);
  INSERT INTO jojo_workspace_dev.brands(id,code,name) VALUES(k,'QA-HANDOFF','QA');
  INSERT INTO jojo_workspace_dev.companies(id,brand_id,name) VALUES(k,k,'QA');
  INSERT INTO jojo_workspace_dev.locations(id,brand_id,name) VALUES(k,k,'QA');
  INSERT INTO jojo_workspace_dev.divisions(id,name) VALUES(k,'QA');
  INSERT INTO jojo_workspace_dev.positions(id,division_id,name) VALUES(k,k,'QA');
  INSERT INTO jojo_workspace_dev.recruitment_job_targets(job_id,location_id,position_id,headcount)
   VALUES(k,k,k,2);
  INSERT INTO jojo_workspace_dev.employees(id,employee_code,full_name,brand_id,company_id,location_id,position_id)
   VALUES(k,'QAH-01','QA',k,k,k,k),(k+1,'QAH-02','QA2',k,k,k,k);
  IF NOT EXISTS(SELECT FROM jojo_workspace_dev.v_recruitment_handoff WHERE external_application_id=k AND link_state='PENDING' AND offer_status='Accepted') THEN RAISE EXCEPTION 'Pending not visible'; END IF;
  BEGIN
   INSERT INTO jojo_workspace_dev.recruitment_employee_links(id,external_application_id,employee_id,created_by)
    VALUES(k,k+2,k,k);
   RAISE EXCEPTION 'Missing application accepted';
  EXCEPTION WHEN foreign_key_violation THEN
   GET STACKED DIAGNOSTICS problem=CONSTRAINT_NAME;
   IF problem <> 'fk_external_recruitment_application' THEN RAISE; END IF;
  END;
  UPDATE jojo_recruitment_dev.onboarding_transfers SET state='TRANSFERRED' WHERE application_id=k;
  IF NOT EXISTS(SELECT FROM jojo_workspace_dev.v_recruitment_handoff WHERE external_application_id=k AND link_state='TRANSFER_WITHOUT_LINK') THEN RAISE EXCEPTION 'Missing link not detected'; END IF;
  INSERT INTO jojo_workspace_dev.recruitment_employee_links(id,external_application_id,employee_id,created_by)
   VALUES(k,k,k,k);
  IF NOT EXISTS(SELECT FROM jojo_workspace_dev.v_recruitment_handoff WHERE external_application_id=k AND employee_id=k AND placement_matches AND verified AND link_state='LINKED') THEN RAISE EXCEPTION 'Mapping failed'; END IF;
  BEGIN
   INSERT INTO jojo_workspace_dev.recruitment_employee_links(id,external_application_id,employee_id,created_by) VALUES(k+1,k,k+1,k);
   RAISE EXCEPTION 'Duplicate application accepted';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  BEGIN
   INSERT INTO jojo_workspace_dev.recruitment_employee_links(id,external_application_id,employee_id,created_by) VALUES(k+1,k+1,k,k);
   RAISE EXCEPTION 'Duplicate employee accepted';
  EXCEPTION WHEN unique_violation THEN NULL; END;
  RAISE EXCEPTION USING ERRCODE='ZJ001', MESSAGE='Undo fixtures';
 EXCEPTION WHEN SQLSTATE 'ZJ001' THEN NULL;
 END;
 IF EXISTS(SELECT FROM jojo_recruitment_dev.jobs WHERE id=k) OR EXISTS(SELECT FROM jojo_workspace_dev.employees WHERE id=k) THEN RAISE EXCEPTION 'Fixture cleanup failed'; END IF;
END $test$;
