import { useRef, useState } from 'react';
import { bump } from '../animations.js';

// DEMO 5 · E-COMMERCE: mini catálogo + carrito interactivo.
const PRODUCTS = [
  { id: 'shoes', name: 'Zapatillas AERO X', price: 89.9, icon: '👟', variants: ['Cian', 'Violeta', 'Plata'] },
  { id: 'bag', name: 'Mochila Nova', price: 59, icon: '🎒', variants: ['Negro', 'Violeta'] },
  { id: 'cap', name: 'Gorra Pixel', price: 24.5, icon: '🧢', variants: ['Cian', 'Blanca'] },
];
const FREE_SHIPPING = 100;
const SHIPPING = 4.95;
const eur = (n) => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

export default function EcommerceDemo() {
  const [variant, setVariant] = useState({ shoes: 'Cian', bag: 'Negro', cap: 'Cian' });
  const [cart, setCart] = useState([]); // [{key, id, variant, qty}]
  const [done, setDone] = useState(false);
  const badgeRef = useRef(null);

  const add = (p) => {
    const v = variant[p.id];
    const key = `${p.id}-${v}`;
    setDone(false);
    setCart((c) => (c.some((i) => i.key === key) ? c.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i)) : [...c, { key, id: p.id, variant: v, qty: 1 }]));
    bump(badgeRef.current);
  };
  const change = (key, d) => setCart((c) => c.map((i) => (i.key === key ? { ...i, qty: i.qty + d } : i)).filter((i) => i.qty > 0));

  const lines = cart.map((i) => ({ ...i, product: PRODUCTS.find((p) => p.id === i.id) }));
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING ? 0 : SHIPPING;
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const missing = Math.max(0, FREE_SHIPPING - subtotal);

  return (
    <div className="demo demo--shop">
      <div className="products">
        {PRODUCTS.map((p) => (
          <article key={p.id} className="product">
            <div className="product__img">{p.icon}</div>
            <h4>{p.name}</h4>
            <b>{eur(p.price)}</b>
            <select value={variant[p.id]} onChange={(e) => setVariant((v) => ({ ...v, [p.id]: e.target.value }))} aria-label={`Variante de ${p.name}`}>
              {p.variants.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <button className="btn btn--primary btn--small" onClick={() => add(p)}>
              Añadir
            </button>
          </article>
        ))}
      </div>

      <div className="cart">
        <div className="cart__head">
          <h4>Tu carrito</h4>
          <span ref={badgeRef} className="cart__badge">
            {count}
          </span>
        </div>

        {lines.length === 0 ? (
          <p className="demo__hint">Añade productos para ver el carrito en acción</p>
        ) : (
          <ul>
            {lines.map((l) => (
              <li key={l.key}>
                <span>
                  {l.product.icon} {l.product.name} <small>· {l.variant}</small>
                </span>
                <span className="qty">
                  <button onClick={() => change(l.key, -1)} aria-label="Quitar uno">
                    −
                  </button>
                  {l.qty}
                  <button onClick={() => change(l.key, 1)} aria-label="Añadir uno">
                    +
                  </button>
                </span>
                <b>{eur(l.product.price * l.qty)}</b>
              </li>
            ))}
          </ul>
        )}

        {lines.length > 0 && (
          <>
            <p className="cart__ship">{missing > 0 ? `Te faltan ${eur(missing)} para el envío gratis` : '✓ Envío gratis'}</p>
            <div className="cart__sum">
              <span>Subtotal</span>
              <span>{eur(subtotal)}</span>
              <span>Envío</span>
              <span>{shipping ? eur(shipping) : 'Gratis'}</span>
              <b>Total</b>
              <b>{eur(subtotal + shipping)}</b>
            </div>
            <button
              className="btn btn--primary"
              onClick={() => {
                setDone(true);
                setCart([]);
              }}
            >
              Finalizar compra
            </button>
          </>
        )}
        {done && <p className="cart__ok">¡Pedido simulado! En una tienda real aquí se abre la pasarela de pago segura.</p>}
      </div>
    </div>
  );
}
