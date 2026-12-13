#!/usr/bin/env python3
"""MediCore demo analytics service. Uses synthetic/sample records only."""
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from collections import Counter

HOST, PORT = '127.0.0.1', 5001

class Handler(BaseHTTPRequestHandler):
    def _send(self, status, payload):
        body = json.dumps(payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == '/health':
            return self._send(200, {'service': 'python-analytics', 'status': 'online'})
        return self._send(404, {'error': 'Not found'})

    def do_POST(self):
        if self.path != '/analytics':
            return self._send(404, {'error': 'Not found'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            payload = json.loads(self.rfile.read(length) or b'{}')
            patients = payload.get('patients', [])
            appointments = payload.get('appointments', [])
            inventory = payload.get('inventory', [])
            invoices = payload.get('invoices', [])
            departments = Counter(p.get('department', 'Other') for p in patients)
            statuses = Counter(a.get('status', 'Unknown') for a in appointments)
            low_stock = [m for m in inventory if int(m.get('stock', 0)) <= int(m.get('reorderLevel', 0))]
            revenue = sum(float(i.get('amount', 0)) for i in invoices)
            paid = sum(float(i.get('amount', 0)) for i in invoices if i.get('status') == 'Paid')
            # These are illustrative monthly values for the demo dashboard, not hospital forecasts.
            monthly = [
                {'month': 'Jul', 'patients': 42}, {'month': 'Aug', 'patients': 51},
                {'month': 'Sep', 'patients': 48}, {'month': 'Oct', 'patients': 63},
                {'month': 'Nov', 'patients': 71}, {'month': 'Dec', 'patients': max(appointments.__len__(), len(patients) * 8)}
            ]
            return self._send(200, {
                'service': 'python-analytics', 'status': 'online',
                'departmentDistribution': [{'name': k, 'value': v} for k, v in departments.most_common()],
                'appointmentStatus': [{'name': k, 'value': v} for k, v in statuses.items()],
                'monthlyVisits': monthly,
                'inventoryAlerts': [{'name': m.get('name'), 'stock': m.get('stock'), 'reorderLevel': m.get('reorderLevel')} for m in low_stock],
                'financials': {'grossRevenue': round(revenue, 2), 'paidRevenue': round(paid, 2), 'pendingRevenue': round(revenue - paid, 2)},
                'note': 'Sample analytics generated from fictional demo records.'
            })
        except (ValueError, TypeError, json.JSONDecodeError) as exc:
            return self._send(400, {'error': f'Invalid analytics input: {exc}'})

    def log_message(self, fmt, *args):
        print(f'[Python Analytics] {fmt % args}')

if __name__ == '__main__':
    print(f'Python analytics service running at http://{HOST}:{PORT}')
    HTTPServer((HOST, PORT), Handler).serve_forever()
