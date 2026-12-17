'use client';
import LogoImage from '@/assets/logo.svg';
import SignatureImage from '@/assets/SimranSignature.png';
import { money, dLong, dShort } from './utils';
import './invoice-sheet.css';
const logoSrc = LogoImage?.src ?? LogoImage;
const signatureSrc = SignatureImage?.src ?? SignatureImage;

const BANK = {
  name: 'Hora services',
  account: '5020 0085 9534 18',
  ifsc: 'HDFC0001768',
  type: 'Current',
  bank: 'HDFC',
};

// ---- amount in words (Indian system) ----
const A = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
const B = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
const two = n => (n < 20 ? A[n] : B[Math.floor(n / 10)] + (n % 10 ? ' ' + A[n % 10] : ''));
const three = n =>
  (n >= 100 ? A[Math.floor(n / 100)] + ' HUNDRED' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
const rupeesInWords = amt => {
  let n = Math.round(Number(amt) || 0);
  if (!n) return 'ZERO RUPEES ONLY';
  const out = [];
  for (const [v, l] of [[10000000, 'CRORE'], [100000, 'LAKH'], [1000, 'THOUSAND']]) {
    const q = Math.floor(n / v);
    if (q) { out.push(two(q) + ' ' + l); n %= v; }
  }
  if (n) out.push(three(n));
  return out.join(' ') + ' RUPEES ONLY';
};

function Party({ title, p = {} }) {
  return (
    <div className="hbox">
      <h3>{title}</h3>
      <b>{p.name}</b>
      {p.address && <div>{p.address}</div>}
      {p.email && <div><b>Email:</b> {p.email}</div>}
      {p.phone && <div><b>Phone:</b> {p.phone}</div>}
    </div>
  );
}

const Row = ({ k, v }) => (v ? <div className="prow"><b>{k}:</b> {v}</div> : null);

// HTML string / array / objects ({name}, {title}) -> clean list of plain-text lines
const htmlToList = (v) => {
  const arr = Array.isArray(v) ? v : v ? [v] : [];
  return arr
    .map((s) => (s && typeof s === 'object' ? s.name ?? s.title ?? '' : s))
    .flatMap((s) =>
      String(s)
        .replace(/<\/(div|p|li)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .split('\n')
    )
    .map((s) => s.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean);
};

export default function InvoiceSheet({ inv, type = 'proforma' }) {
  const isProforma = type === 'proforma';
  const p = inv.product || {};
  const bank = inv.bank || BANK;

  const included = htmlToList(p.inclusion ?? p.inclusions ?? p.included ?? inv.inclusion);
  const addOns = htmlToList(p.addOns ?? inv.addOns);
  const comments = Array.isArray(p.comments) ? p.comments : p.comments ? [p.comments] : [];
  const terms = inv.terms || [];
  const label = isProforma ? 'Performa Invoice' : 'Invoice';

  return (
    <div className="hsheet">
      <div className="hhead">
        <div>
          <h1 className="htitle">HORA- <span>{label}</span></h1>
          <table className="hmeta">
            <tbody>
              <tr><td>{label} No #</td><td><b>{inv.invoiceNo}</b></td></tr>
              <tr><td>{label} Date</td><td>{dLong(inv.invoiceDate)}</td></tr>
              <tr><td>Business Registration no.</td><td>{inv.businessRegNo}</td></tr>
              <tr><td>PAN No</td><td>{inv.pan}</td></tr>
            </tbody>
          </table>
        </div>
        <img className="hlogo" src={logoSrc} alt="Hora" />
      </div>

      <div className="hparties">
        <Party title="Billed By" p={inv.billedBy} />
        <Party title="Billed To" p={inv.billedTo} />
      </div>

      <table className="hitems">
        <thead>
          <tr>
            <th>ITEMS</th>
            {isProforma ? (
              <>
                <th className="r">ADVANCE AMOUNT</th>
                <th className="r">REMAINING BALANCE</th>
              </>
            ) : (
              <th>Order ID</th>
            )}
            <th className="r">TOTAL AMOUNT</th>
          </tr>
        </thead>
        <tbody>
          <tr className="main">
            <td>1.&nbsp; {inv.itemTitle}</td>
            {isProforma ? (
              <>
                <td className="r">{money(inv.advance)}</td>
                <td className="r">{money(inv.remaining)}</td>
              </>
            ) : (
              <td>{inv.orderId}</td>
            )}
            <td className="r"><b>{money(inv.total)}</b></td>
          </tr>
          <tr className="detail">
            <td colSpan={isProforma ? 4 : 3}>
              <Row k="Product Name" v={p.name} />
              <Row k="Order Date" v={dShort(p.date)} />
              <Row k="Order City" v={p.city} />
              <Row k="Order Address" v={p.address} />
              <Row k="Order Time" v={p.time} />
              {comments.length === 1 && <Row k="Order Comments" v={comments[0]} />}
              {comments.length > 1 && (
                <div className="pinc">
                  <div><b>Order Comments:</b></div>
                  {p.commentsOrdered
                    ? <ol>{comments.map((x, i) => <li key={i}>{x}</li>)}</ol>
                    : comments.map((x, i) => <div key={i}>{x}</div>)}
                </div>
              )}
              {addOns.length > 0 && (
                <div className="pinc">
                  <div><b>Add-ons:</b></div>
                  <ul>{addOns.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              )}
              {included.length > 0 && (
                <div className="pinc">
                  <div><b>Order Included:</b></div>
                  <ul>{included.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="hfoot">
        {isProforma && (
          <div className="hwords">Total (in words) : {rupeesInWords(inv.total)}</div>
        )}

        <div className="htotal"><span>Total (INR)</span><b>{money(inv.total)}</b></div>

        {isProforma && (
          <div className="hbox hbank">
            <h3>Bank Details</h3>
            <div><b>Account Name</b> &nbsp; {bank.name}</div>
            <div><b>Account Number</b> &nbsp; {bank.account}</div>
            <div><b>IFSC</b> &nbsp; {bank.ifsc}</div>
            <div><b>Account Type</b> &nbsp; {bank.type}</div>
            <div><b>Bank</b> &nbsp; {bank.bank}</div>
          </div>
        )}

        <div className="hsign">
          <img className="hsign-img" src={signatureSrc} alt="Signature" />
          <div className="hsign-label">Authorised Signatory</div>
        </div>

        {terms.length > 0 && (
          <div className="hterms">
            <h4>Terms and Conditions</h4>
            <ol>{terms.map((t, i) => <li key={i}>{t}</li>)}</ol>
          </div>
        )}
      </div>
    </div>
  );
}