-- Development-only seed data. Passwords are deliberately not seeded; use an Argon2id hash from the application layer.
DO $$
DECLARE v_state uuid; v_village uuid; v_union uuid; v_society uuid; v_center uuid; v_farmer uuid; v_user uuid; v_animal uuid; v_company uuid; v_policy uuid;
BEGIN
 SELECT id INTO v_state FROM states WHERE code='KA'; SELECT id INTO v_village FROM villages WHERE code='HOB'; SELECT id INTO v_union FROM dairy_unions WHERE code='KMF-KA'; SELECT id INTO v_society FROM dairy_societies WHERE code='SOC-HOB'; SELECT id INTO v_center FROM collection_centers WHERE code='CC-HOB';
 INSERT INTO users(email,mobile_number,full_name,status) VALUES ('demo.farmer@ksheeralink.local','+919876543210','Ramesh Kumar','active') ON CONFLICT (email) DO UPDATE SET full_name=EXCLUDED.full_name RETURNING id INTO v_user;
 INSERT INTO farmers(user_id,farmer_id,full_name,mobile_number,email,village_id,society_id,status) VALUES (v_user,'KL-F-001','Ramesh Kumar','+919876543210','demo.farmer@ksheeralink.local',v_village,v_society,'active') ON CONFLICT (farmer_id) DO UPDATE SET user_id=EXCLUDED.user_id RETURNING id INTO v_farmer;
 INSERT INTO user_roles(user_id,role_id) SELECT v_user,id FROM roles WHERE name='farmer' ON CONFLICT DO NOTHING;

 -- Development-only admin identities. The demo endpoint issues sessions only when demo mode is enabled.
 INSERT INTO users(email,full_name,status) VALUES
   ('superadmin@ksheeralink.local','Demo Super Admin','active'),
   ('district.admin@ksheeralink.local','Demo District Admin','active'),
   ('society.admin@ksheeralink.local','Demo Society Admin','active'),
   ('vet.doctor@ksheeralink.local','Demo Veterinary Doctor','active'),
   ('insurance.officer@ksheeralink.local','Demo Insurance Officer','active')
 ON CONFLICT (email) DO UPDATE SET full_name=EXCLUDED.full_name,status='active';
 INSERT INTO user_roles(user_id,role_id)
 SELECT u.id,r.id FROM users u JOIN roles r ON r.name = CASE u.email
   WHEN 'superadmin@ksheeralink.local' THEN 'super_admin'
   WHEN 'district.admin@ksheeralink.local' THEN 'state_kmf_admin'
   WHEN 'society.admin@ksheeralink.local' THEN 'society_admin'
   WHEN 'vet.doctor@ksheeralink.local' THEN 'ai_doctor'
   WHEN 'insurance.officer@ksheeralink.local' THEN 'insurance_officer'
 END WHERE u.email IN (
   'superadmin@ksheeralink.local',
   'district.admin@ksheeralink.local',
   'society.admin@ksheeralink.local',
   'vet.doctor@ksheeralink.local',
   'insurance.officer@ksheeralink.local'
 ) ON CONFLICT DO NOTHING;

 INSERT INTO milk_collections(collection_number,farmer_id,collection_center_id,collected_at,session,quantity_litres,rate_per_litre,status) VALUES ('MC-DEMO-001',v_farmer,v_center,now()-interval '1 day','morning',18.400,38.50,'completed') ON CONFLICT DO NOTHING;
 INSERT INTO animals(farmer_id,animal_id,qr_code,rfid_tag,species,breed,gender,date_of_birth,health_status) VALUES (v_farmer,'KL-A-001','QR-KL-A-001','RFID-KL-001','Cattle','Holstein Friesian','female','2022-04-12','healthy') ON CONFLICT (animal_id) DO UPDATE SET farmer_id=EXCLUDED.farmer_id RETURNING id INTO v_animal;
 INSERT INTO insurance_companies(name,registration_number) VALUES ('Ksheera Secure Insurance','DEV-INS-001') ON CONFLICT (name) DO UPDATE SET registration_number=EXCLUDED.registration_number RETURNING id INTO v_company;
 INSERT INTO insurance_policies(animal_id,company_id,policy_number,coverage_amount,premium,starts_on,expires_on,status) VALUES (v_animal,v_company,'POL-DEMO-001',75000,2400,current_date,current_date+interval '1 year','active') ON CONFLICT (policy_number) DO NOTHING;
END $$;
