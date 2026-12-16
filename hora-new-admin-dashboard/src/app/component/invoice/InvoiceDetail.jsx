'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { fetchInvoice, saveInvoiceImage, imageUrl } from './invoiceService';
import {
  blobToDataUrl,
  captureAsBlob,
  captureAsDataUrl,
  downloadBlob,
  downloadPdf,
} from './exportInvoice';
import InvoiceSheet from './InvoiceSheet';
import { BASE } from './utils';
import ArrowIcon from '@/assets/arrow.svg';
import './invoice-common.css';
import './invoice-detail.css';

const arrowSrc = ArrowIcon?.src ?? ArrowIcon;
const isAbort = e => e?.name === 'AbortError';
const stripQ = s => String(s || '').split('?')[0];

export default function InvoiceDetail({ orderId }) {
  const sheetRef = useRef(null);
  const autoSaved = useRef(false);
  const proformaImg = useRef('');                       // proforma image ka path
  const [docType, setDocType] = useState('proforma');    // 'proforma' | 'invoice'
  const [hasProforma, setHasProforma] = useState(false);
  const [hasInvoice, setHasInvoice] = useState(false);
  const [data, setData] = useState(null);                // { invoice, image }
  const [regenerate, setRegenerate] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);

  const isInvoice = docType === 'invoice';
  const docLabel = isInvoice ? 'Invoice' : 'Proforma invoice';
  const filePrefix = isInvoice ? 'invoice' : 'proforma';

  // Safety: agar backend invoice ke liye bhi proforma ki hi image bhej raha hai,
  // to wo image invoice view mein kabhi na dikhe.
  const mismatch = isInvoice && Boolean(data?.image) && Boolean(proformaImg.current)
    && stripQ(data.image) === proformaImg.current;
  const image = mismatch ? null : data?.image;

  const showSaved = Boolean(image) && !regenerate;
  const showSheet = Boolean(data?.invoice) && !showSaved;

  const load = useCallback(async signal => {
    setBusy(true);
    setError('');
    try {
      const res = await fetchInvoice(orderId, signal, docType);
      setData(res);
      if (docType === 'proforma' && res?.image) {
        proformaImg.current = stripQ(res.image);
        setHasProforma(true);
        // sirf check: is order ka invoice pehle se bana hai ya nahi
        fetchInvoice(orderId, signal, 'invoice')
          .then(r => setHasInvoice(Boolean(r?.image) && stripQ(r.image) !== proformaImg.current))
          .catch(() => {});
      }
      if (docType === 'invoice' && res?.image && stripQ(res.image) !== proformaImg.current) {
        setHasInvoice(true);
      }
      setRegenerate(false);
      setBusy(false);
    } catch (e) {
      if (isAbort(e)) return;
      setError(e.message);
      setData(null);
      setBusy(false);
    }
  }, [orderId, docType]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const switchType = type => {
    if (type === docType) return;
    autoSaved.current = false;
    setNotice('');
    setData(null);
    setDocType(type);
  };

  const run = async (task, fallback) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await task();
    } catch (e) {
      setError(e.message || fallback);
    } finally {
      setBusy(false);
    }
  };

  const fetchSavedBlob = async () => {
    const res = await fetch(imageUrl(image), { cache: 'no-store' });
    if (!res.ok) throw new Error('Could not read the saved image.');
    return res.blob();
  };

  const saveImage = () => {
    if (mismatch) return;
    if (image && !window.confirm(`Order #${orderId} already has a saved ${docLabel.toLowerCase()} image. Replace it?`)) return;
    return run(async () => {
      await saveInvoiceImage(orderId, await captureAsBlob(sheetRef.current), docType);
      await load();
      setNotice(`${docLabel} for order #${orderId} saved.`);
    }, 'Could not save the image.');
  };

  const downloadImage = () =>
    run(async () => {
      const blob = showSaved ? await fetchSavedBlob() : await captureAsBlob(sheetRef.current);
      downloadBlob(blob, `${filePrefix}-${orderId}.png`);
    }, 'Download failed.');

  const savePdf = () =>
    run(async () => {
      const dataUrl = showSaved
        ? await blobToDataUrl(await fetchSavedBlob())
        : await captureAsDataUrl(sheetRef.current);
      await downloadPdf(dataUrl, `${filePrefix}-${orderId}.pdf`);
    }, 'Could not create the PDF.');

  useEffect(() => {
    if (!data?.invoice || image || mismatch) return;
    const t = setTimeout(() => {
      if (autoSaved.current) return;
      autoSaved.current = true;
      saveImage();
    }, 400);
    return () => clearTimeout(t);
  }, [data]);

  return (
    <div className="hinv">
      <div className="bar noprint">
        <Link className="back" href={BASE} aria-label="Back to all invoices">
          <img className="back-img" src={arrowSrc} alt="" />
        </Link>
        <h2>{docLabel} – Order #{orderId}</h2>
        <span className="spacer" />

        {/* Do alag views: Proforma  |  Invoice */}
        {isInvoice ? (
          <button type="button" className="btn ghost" disabled={busy} onClick={() => switchType('proforma')}>
            View Proforma
          </button>
        ) : (
          hasProforma && (
            <button type="button" className="btn" disabled={busy} onClick={() => switchType('invoice')}>
              {hasInvoice ? 'View Invoice' : 'Generate Invoice'}
            </button>
          )
        )}

        {data && (
          <>
            {showSheet && !mismatch && (
              <button type="button" className="btn" disabled={busy} onClick={saveImage}>
                {busy ? 'Please wait...' : `Save ${docLabel.toLowerCase()} image`}
              </button>
            )}
            {(showSaved || showSheet) && (
              <>
                <button type="button" className="btn ghost" disabled={busy} onClick={downloadImage}>Download image</button>
                <button type="button" className="btn ghost" disabled={busy} onClick={savePdf}>Download PDF</button>
                <button type="button" className="btn ghost" onClick={() => window.print()}>Print</button>
              </>
            )}
            {showSaved && (
              <button type="button" className="btn ghost" onClick={() => setRegenerate(true)}>Regenerate</button>
            )}
            {showSheet && image && (
              <button type="button" className="btn ghost" disabled={busy} onClick={() => setRegenerate(false)}>Cancel</button>
            )}
          </>
        )}
      </div>

      {busy && !data && <p className="note noprint">Loading...</p>}
      {error && <p className="err noprint" role="alert">{error}</p>}
      {mismatch && !error && (
        <p className="err noprint" role="alert">
          Server abhi invoice type support nahi kar raha (proforma wali image aa rahi hai), isliye invoice save nahi hoga. Backend mein ?type=invoice add karo.
        </p>
      )}
      {notice && !error && <p className="note noprint" role="status">{notice}</p>}
      {data && !data.invoice && !image && !busy && (
        <p className="err noprint" role="alert">Invoice data was not returned by the server.</p>
      )}

      {showSaved && (
        <img
          key={docType}
          className="himg"
          src={imageUrl(image)}
          alt={`${docLabel} ${orderId}`}
          onError={() => {
            setNotice('');
            setError('The invoice is saved, but its image cannot be loaded (check the uploads URL). Showing the live invoice instead.');
            setRegenerate(true);
          }}
        />
      )}

      {showSheet && (
        <div className="hscroll">
          <div ref={sheetRef} className="hcapture">
            <InvoiceSheet key={docType} inv={data.invoice} type={docType} />
          </div>
        </div>
      )}
    </div>
  );
}