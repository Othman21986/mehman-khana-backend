export default function Home() {
  return (
    <main>
      <h1>Mehman Khana by Othman — Shared Order Backend</h1>
      <p>
        One API + database for the customer website, customer app, admin panel,
        POS and rider app. This service has no UI — use the API below.
      </p>
      <ul>
        <li><code>GET /api/health</code> — service check</li>
        <li><code>GET /api/menu</code> — full menu (44 items)</li>
        <li><code>POST /api/orders</code> — create an order (min Rs. 550, delivery fee Rs. 50)</li>
        <li><code>GET /api/orders</code> — list orders (staff token, or ?phone= for customers)</li>
        <li><code>GET /api/orders/[id]</code> — one order (id or MK- code)</li>
        <li><code>GET /api/track?code=MK-123456&amp;phone=03xx</code> — customer tracking</li>
        <li><code>GET /api/riders</code> — rider list (staff token)</li>
      </ul>
      <p>See README.md and DEPLOY.md for auth tokens and deployment.</p>
    </main>
  );
}
