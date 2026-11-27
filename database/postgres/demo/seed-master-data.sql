-- Synthetic demonstration data, NOT imported from Ultra and NOT opening balances.
-- Run only in a dedicated demo database after migrations 001-017:
-- PGOPTIONS='-c wood_erp.demo_seed=approved' psql ... -v ON_ERROR_STOP=1 -f this-file
BEGIN;
DO $$ BEGIN
 IF current_setting('wood_erp.demo_seed',true) IS DISTINCT FROM 'approved' THEN
  RAISE EXCEPTION 'Set wood_erp.demo_seed=approved only for a dedicated demonstration database';
 END IF;
 IF to_regclass('production_completions') IS NULL THEN
  RAISE EXCEPTION 'Apply the complete schema through migration 017 first';
 END IF;
END $$;

INSERT INTO units_of_measure(code,name_ar,name_en,precision_digits) VALUES
 ('DEMO-PCS','قطعة','Piece',0),('DEMO-SHEET','لوح','Sheet',0),('DEMO-M3','متر مكعب','Cubic metre',4)
ON CONFLICT(code) DO NOTHING;
INSERT INTO warehouses(code,name_ar,name_en,warehouse_type) VALUES
 ('DEMO-RAW','مخزن خامات تجريبي','Demo raw materials','raw_material'),
 ('DEMO-FG','مخزن منتج تام تجريبي','Demo finished goods','finished_goods')
ON CONFLICT(code) DO NOTHING;
INSERT INTO parties(code,party_type,name_ar,name_en) VALUES
 ('DEMO-CUSTOMER','customer','عميل أثاث تجريبي','Synthetic furniture customer'),
 ('DEMO-SUPPLIER','supplier','مورد أخشاب تجريبي','Synthetic timber supplier')
ON CONFLICT(code) DO NOTHING;
INSERT INTO items(code,name_ar,name_en,item_type,base_unit_id,stock_tracked,classification)
SELECT v.code,v.name_ar,v.name_en,v.kind,u.id,true,'materials' FROM (VALUES
 ('DEMO-MDF18-WH','MDF أبيض 18 مم 2440 × 1220 مم','White MDF 18 mm, 2440 x 1220 mm','raw_material','DEMO-SHEET'),
 ('DEMO-PLY18','أبلكاش 18 مم 2440 × 1220 مم','Plywood 18 mm, 2440 x 1220 mm','raw_material','DEMO-SHEET'),
 ('DEMO-OAK','خشب بلوط تجريبي','Demo oak timber','raw_material','DEMO-M3'),
 ('DEMO-PINE','خشب صنوبر تجريبي','Demo pine timber','raw_material','DEMO-M3'),
 ('DEMO-HINGE','مفصلة تجريبية','Demo cabinet hinge','accessory','DEMO-PCS'),
 ('DEMO-DESK','مكتب MDF تجريبي','Demo MDF desk','finished_good','DEMO-PCS')
) AS v(code,name_ar,name_en,kind,unit_code)
JOIN units_of_measure u ON u.code=v.unit_code
ON CONFLICT(code) DO NOTHING;
COMMIT;
