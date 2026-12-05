var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');

var invoice = require('../lib/invoice');
var reports = require('../lib/reports');

var fixturePath = path.join(__dirname, '..', 'data', 'db.json');
var db = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));

test('invoice figures match every stored non-cancelled order', function () {
  db.orders.forEach(function (order) {
    if (order.status === 'cancelled') return;
    var figures = invoice.computeInvoiceFigures(order);
    assert.equal(figures.subtotal, order.subtotal, 'subtotal for order ' + order.id);
    assert.equal(figures.discount, order.discount, 'discount for order ' + order.id);
    assert.equal(figures.tax, order.tax, 'GST for order ' + order.id);
    assert.equal(figures.total, order.total, 'total for order ' + order.id);
  });
});

test('reconciliation has no mismatches for the stored invoice history', function () {
  var reconciliation = reports.getGstReconciliation(db);
  assert.equal(reconciliation.totalChecked, 8);
  assert.equal(reconciliation.mismatchCount, 0);
  assert.equal(reconciliation.totalDelta, 0);
});

test('invoice respects capped percentage discounts before calculating GST', function () {
  var wholesaleOrder = db.orders.filter(function (order) {
    return order.id === 1004;
  })[0];
  var figures = invoice.computeInvoiceFigures(wholesaleOrder);

  assert.equal(figures.discount, 150);
  assert.equal(figures.tax, 104.5);
  assert.equal(figures.total, 2194.5);
});
