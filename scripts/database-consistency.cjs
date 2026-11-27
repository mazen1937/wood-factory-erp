// One database snapshot; numeric comparisons stay in PostgreSQL, never JS floats.
const {COST_SOURCES}=require('../apps/api/dist/finance/monthly-finance.sql');
const checks=[
 ['warehouse_stock',`WITH ledger AS (SELECT item_id,warehouse_id,SUM(CASE WHEN movement_type IN ('production_issue','sale_issue') THEN -quantity ELSE quantity END) qty FROM inventory_movements GROUP BY item_id,warehouse_id)
 SELECT COALESCE(l.item_id,b.item_id)::text reference FROM ledger l FULL JOIN inventory_balances b USING(item_id,warehouse_id) WHERE COALESCE(l.qty,0)<>COALESCE(b.quantity_on_hand,0)`],
 ['item_quantity',`WITH balances AS (SELECT item_id,SUM(quantity_on_hand) qty FROM inventory_balances GROUP BY item_id)
 SELECT COALESCE(b.item_id,c.item_id)::text reference FROM balances b FULL JOIN inventory_item_costs c USING(item_id) WHERE COALESCE(b.qty,0)<>COALESCE(c.quantity_on_hand,0)`],
 ['stock_value',`WITH ledger AS (SELECT item_id,SUM(CASE WHEN movement_type IN ('production_issue','sale_issue') THEN -total_cost ELSE total_cost END) value FROM inventory_movements GROUP BY item_id)
 SELECT COALESCE(l.item_id,c.item_id)::text reference FROM ledger l FULL JOIN inventory_item_costs c USING(item_id) WHERE COALESCE(l.value,0)<>COALESCE(c.inventory_value,0)`],
 ['average_cost',`SELECT item_id::text reference FROM inventory_item_costs WHERE average_unit_cost<>CASE WHEN quantity_on_hand=0 THEN 0 ELSE ROUND(inventory_value/quantity_on_hand,4) END OR (quantity_on_hand=0 AND inventory_value<>0)`],
 ['production_cost_sources',`WITH ${COST_SOURCES} SELECT COALESCE(x.id,c.source_id)::text reference FROM cost_sources x FULL JOIN production_cost_entries c ON c.source_type=x.type AND c.source_id=x.id
 WHERE x.id IS NULL OR c.id IS NULL OR x.amount<>c.amount OR x.job_id<>c.production_order_id OR x.treatment<>c.treatment OR x.day<>c.posting_date OR x.item_id IS DISTINCT FROM c.item_id`],
 ['material_stock_links',`SELECT COALESCE(p.id,m.id)::text reference FROM production_material_postings p FULL JOIN (SELECT * FROM inventory_movements WHERE movement_type IN ('production_issue','production_return')) m ON m.id=p.inventory_movement_id
 WHERE p.id IS NULL OR m.id IS NULL OR p.quantity<>m.quantity OR p.amount<>m.total_cost OR p.item_id<>m.item_id OR p.warehouse_id<>m.warehouse_id OR p.posting_date<>m.movement_date OR m.movement_type<>CASE WHEN p.original_issue_id IS NULL THEN 'production_issue' ELSE 'production_return' END`],
 ['material_return_scope',`SELECT r.id::text reference FROM production_material_postings r JOIN production_material_postings i ON i.id=r.original_issue_id WHERE i.original_issue_id IS NOT NULL OR r.production_order_id<>i.production_order_id OR r.item_id<>i.item_id OR r.warehouse_id<>i.warehouse_id OR r.unit_cost<>i.unit_cost OR r.posting_date<i.posting_date`],
 ['material_return_and_waste',`SELECT i.id::text reference FROM production_material_postings i WHERE i.original_issue_id IS NULL AND
 COALESCE((SELECT SUM(quantity) FROM production_material_postings r WHERE r.original_issue_id=i.id),0)+COALESCE((SELECT SUM(quantity) FROM production_material_waste w WHERE w.original_issue_id=i.id),0)>i.quantity`],
 ['finance_line_totals',`SELECT d.id::text reference FROM finance_documents d LEFT JOIN LATERAL (SELECT COUNT(*) n,SUM(net) net,SUM(tax) tax,SUM(cogs) cogs FROM finance_lines WHERE document_id=d.id) l ON true
 WHERE d.kind IN ('sale','sales_return','purchase_fg') AND (l.n=0 OR l.net<>d.net OR l.tax<>d.tax OR (d.kind<>'purchase_fg' AND l.cogs<>d.cogs))`],
 ['finance_stock_links',`SELECT l.id::text reference FROM finance_lines l JOIN finance_documents d ON d.id=l.document_id LEFT JOIN inventory_movements m ON m.operation_id=l.id WHERE m.id IS NULL OR m.item_id<>l.item_id OR m.warehouse_id<>l.warehouse_id OR m.quantity<>l.quantity OR m.total_cost<>l.cogs OR m.movement_date<>d.posting_date OR m.movement_type<>CASE d.kind WHEN 'sale' THEN 'sale_issue' WHEN 'sales_return' THEN 'sales_return' WHEN 'purchase_fg' THEN 'finished_purchase' WHEN 'production_completion' THEN 'production_completion' ELSE 'invalid' END`],
 ['obligations',`SELECT d.id::text reference FROM finance_documents d WHERE d.kind IN ('sale','purchase_fg','expense','supplier_invoice','wage_payable') AND d.total<>COALESCE((SELECT SUM(amount) FROM finance_obligations WHERE document_id=d.id),0)`],
 ['settlements',`SELECT d.id::text reference FROM finance_documents d WHERE d.kind IN ('customer_receipt','supplier_payment') AND d.total<>COALESCE((SELECT SUM(amount) FROM finance_settlements WHERE document_id=d.id),0)`],
 ['debt_overallocation',`SELECT id::text reference FROM finance_obligation_balances WHERE outstanding<0 UNION ALL SELECT id::text FROM finance_settlement_balances WHERE available<0`],
 ['allocation_parties',`SELECT a.id::text reference FROM finance_allocations a JOIN finance_settlements s ON s.id=a.settlement_id JOIN finance_obligations o ON o.id=a.obligation_id WHERE s.side<>o.side OR s.party_id IS DISTINCT FROM o.party_id OR s.worker_name IS DISTINCT FROM o.worker_name`],
 ['treasury_legs',`SELECT d.id::text reference FROM finance_documents d LEFT JOIN LATERAL (SELECT COUNT(*) n,COALESCE(SUM(amount),0) amount,COUNT(*) FILTER(WHERE abs(amount)<>d.total OR posting_date<>d.posting_date) bad FROM finance_treasury_movements WHERE document_id=d.id) m ON true
 WHERE (d.kind='transfer' AND (m.n<>2 OR m.amount<>0 OR m.bad<>0)) OR (d.kind IN ('customer_receipt','opening_treasury') AND (m.n<>1 OR m.amount<>d.total OR m.bad<>0)) OR (d.kind IN ('supplier_payment','customer_refund') AND (m.n<>1 OR m.amount<>-d.total OR m.bad<>0))`],
 ['production_completion_cost',`SELECT c.id::text reference FROM production_completions c JOIN production_orders p ON p.id=c.production_order_id JOIN finance_documents d ON d.id=c.document_id JOIN finance_lines l ON l.id=c.line_id
 WHERE c.cost<>COALESCE((SELECT SUM(amount) FROM production_cost_entries WHERE production_order_id=p.id AND treatment='direct'),0) OR c.cost<>d.total OR c.cost<>l.cogs OR c.quantity<>l.quantity OR c.quantity<>p.planned_quantity OR p.status<>'completed' OR l.document_id<>d.id OR d.kind<>'production_completion' OR c.posting_date<>d.posting_date OR c.quantity<>COALESCE((SELECT SUM(quantity) FROM production_acceptances WHERE production_order_id=p.id AND status='transferred'),0)`]
];
async function verifyConsistency(client){
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 try{
  await client.query("SET LOCAL statement_timeout='30s'");
  // Fail closed if administration migration is missing; never call a partial audit clean.
  await client.query('SELECT session_version,admin_version FROM users LIMIT 0');
  await client.query('SELECT factory_name FROM program_settings LIMIT 0');
  const identity=await client.query('SELECT current_database() AS database,current_schema() AS schema');
  const results=[];
  for(const [name,sql] of checks){
   const {rows}=await client.query(`SELECT COUNT(*)::text AS violations,COALESCE(jsonb_agg(reference) FILTER(WHERE sample_no<=20),'[]'::jsonb) AS samples FROM (SELECT reference,row_number() OVER () sample_no FROM (${sql}) findings) numbered`);
   results.push({name,...rows[0]});
  }
  await client.query('COMMIT');
  return {status:results.every(r=>r.violations==='0')?'passed':'inconsistent',target:identity.rows[0],checks:results};
 }catch(error){await client.query('ROLLBACK');throw error;}
}
module.exports={checks,verifyConsistency};
