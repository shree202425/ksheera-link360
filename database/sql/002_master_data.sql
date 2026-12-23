-- KsheeraLink 360 master data
INSERT INTO roles (name, description) VALUES
 ('farmer','Farmer portal user'),('society_admin','Dairy society administrator'),('state_admin','State KMF administrator'),('insurance_officer','Insurance operations user'),('ai_doctor','Veterinary and AI doctor user'),('super_admin','Platform administrator') ON CONFLICT DO NOTHING;
INSERT INTO permissions (code, description) VALUES
 ('dashboard.read','Read dashboards'),('farmer.read','Read farmer records'),('farmer.write','Create and update farmer records'),('milk.read','Read milk collections'),('milk.write','Create and update milk collections'),('payments.read','Read payments'),('payments.approve','Approve settlements'),('animals.read','Read animal records'),('animals.write','Update animal health records'),('insurance.read','Read insurance records'),('insurance.write','Process insurance claims'),('reports.read','Read reports'),('reports.export','Download reports'),('admin.manage','Manage platform settings') ON CONFLICT DO NOTHING;
INSERT INTO deduction_types (code,name,description) VALUES ('product','Product deductions','Store product purchases'),('feed','Feed charges','Animal feed charges'),('veterinary','Veterinary charges','Veterinary services'),('insemination','Artificial insemination charges','Breeding services'),('medicine','Medicine charges','Medicines and treatments'),('equipment','Equipment charges','Equipment purchases'),('advance','Cash advance recovery','Recovery of cash advances') ON CONFLICT DO NOTHING;
INSERT INTO appointment_types (code,name,duration_minutes) VALUES ('checkup','Animal check-up',30),('vaccination','Vaccination visit',20),('breeding','Breeding consultation',45),('emergency','Emergency visit',60) ON CONFLICT DO NOTHING;
INSERT INTO product_categories (name) VALUES ('Animal Feed'),('Veterinary Medicines'),('Dairy Equipment'),('Farm Supplies') ON CONFLICT DO NOTHING;
INSERT INTO diseases (code,name) VALUES ('MAST','Mastitis'),('FMD','Foot and mouth disease'),('BRU','Brucellosis'),('BLOAT','Bloat') ON CONFLICT DO NOTHING;
-- KsheeraLink 360 is scoped to Karnataka, India. Existing production rows are preserved;
-- this development seed only provisions the application's supported state.
INSERT INTO states (code,name) VALUES ('KA','Karnataka') ON CONFLICT DO NOTHING;
INSERT INTO districts (state_id,code,name) SELECT id,'BLR-R','Bengaluru Rural' FROM states WHERE code='KA' ON CONFLICT DO NOTHING;
INSERT INTO districts (state_id,code,name) SELECT id,'MYS','Mysuru' FROM states WHERE code='KA' ON CONFLICT DO NOTHING;
INSERT INTO taluks (district_id,code,name) SELECT id,'HOS','Hosur' FROM districts WHERE code='BLR-R' ON CONFLICT DO NOTHING;
INSERT INTO villages (taluk_id,code,name) SELECT id,'HOB','Hobli Village' FROM taluks WHERE code='HOS' ON CONFLICT DO NOTHING;
INSERT INTO dairy_unions (state_id,code,name) SELECT id,'KMF-KA','Karnataka Milk Federation' FROM states WHERE code='KA' ON CONFLICT DO NOTHING;
INSERT INTO dairy_societies (union_id,code,name,village_id) SELECT u.id,'SOC-HOB','Hobli Dairy Cooperative',v.id FROM dairy_unions u, villages v WHERE u.code='KMF-KA' AND v.code='HOB' ON CONFLICT DO NOTHING;
INSERT INTO collection_centers (society_id,code,name) SELECT id,'CC-HOB','Hobli Morning Collection Center' FROM dairy_societies WHERE code='SOC-HOB' ON CONFLICT DO NOTHING;
