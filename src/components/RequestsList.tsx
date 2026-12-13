import { formatFjd } from "../config";
import { serviceLabel, t, townLabel } from "../i18n";
import type { RequestStatus, ServiceRequest, Settings } from "../types";
import { buildWhatsAppLink } from "../validation";

interface RequestsListProps {
  requests: ServiceRequest[];
  settings: Settings;
  onUpdate: (requests: ServiceRequest[]) => boolean;
}

const statusKeys: Record<RequestStatus, "statusNew" | "statusQuoted" | "statusBooked" | "statusDone" | "statusCancelled"> = {
  new: "statusNew",
  quoted: "statusQuoted",
  booked: "statusBooked",
  done: "statusDone",
  cancelled: "statusCancelled",
};

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function displayQuantity(request: ServiceRequest, lang: Settings["language"]): string {
  const formatted = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-US", { maximumFractionDigits: 2 }).format(request.quantityEntered);
  const unit = request.quantityUnit === "sqm"
    ? t("unitSqm", lang)
    : request.quantityUnit === "hour"
      ? t(request.quantityEntered === 1 ? "unitHour" : "unitHours", lang)
      : request.quantityUnit === "load"
        ? t(request.quantityEntered === 1 ? "unitLoad" : "unitLoads", lang)
        : request.quantityUnit;
  return `${formatted} ${unit}`;
}

export function RequestsList({ requests, settings, onUpdate }: RequestsListProps) {
  const lang = settings.language;
  const ordered = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function updateStatus(id: string, status: RequestStatus) {
    onUpdate(requests.map((request) => request.id === id ? { ...request, status } : request));
  }

  function removeRequest(id: string) {
    if (!window.confirm(t("confirmDelete", lang))) return;
    onUpdate(requests.filter((request) => request.id !== id));
  }

  function exportCsv() {
    const headers = [
      "csvName", "csvPhone", "csvEmail", "csvTown", "csvService", "csvQuantity", "csvDate",
      "csvAddress", "csvNotes", "csvSubtotal", "csvCallout", "csvTotal", "csvStatus",
    ] as const;
    const rows = ordered.map((request) => [
      request.name, request.phone, request.email, townLabel(request.town, lang), serviceLabel(request.serviceId, lang),
      displayQuantity(request, lang), request.preferredDate, request.address, request.notes,
      request.subtotal, request.calloutFee, request.total, t(statusKeys[request.status], lang),
    ]);
    const csv = `\uFEFF${[headers.map((key) => csvCell(t(key, lang))), ...rows.map((row) => row.map(csvCell))].map((row) => row.join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fiji-service-requests.csv";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function customerMessage(request: ServiceRequest) {
    return `${settings.businessName}\n${t("quoteFor", lang)}: ${serviceLabel(request.serviceId, lang)}\n${t("total", lang)}: ${formatFjd(request.total, lang)}\n${t("dateLabel", lang)}: ${request.preferredDate}`;
  }

  function requestActions(request: ServiceRequest) {
    return (
      <div className="request-actions">
        <select
          aria-label={`${t("statusLabel", lang)}: ${request.name}`}
          value={request.status}
          onChange={(event) => updateStatus(request.id, event.target.value as RequestStatus)}
        >
          {(Object.keys(statusKeys) as RequestStatus[]).map((status) => <option key={status} value={status}>{t(statusKeys[status], lang)}</option>)}
        </select>
        <a className="button button-small button-whatsapp" href={buildWhatsAppLink(request.phone, customerMessage(request))} target="_blank" rel="noreferrer">{t("whatsappCustomer", lang)}</a>
        <a className="button button-small button-secondary" href={`viber://chat?number=${encodeURIComponent(request.phone)}`}>{t("viberCustomer", lang)}</a>
        <button className="button button-small button-danger-outline" type="button" onClick={() => removeRequest(request.id)}>{t("delete", lang)}</button>
      </div>
    );
  }

  return (
    <section className="requests-page" aria-labelledby="requests-heading">
      <div className="page-heading">
        <div><p className="eyebrow">{t("appTitle", lang)}</p><h1 id="requests-heading">{t("requestsTitle", lang)}</h1></div>
        {ordered.length > 0 && <button className="button button-secondary" type="button" onClick={exportCsv}>{t("exportCsv", lang)} <span aria-hidden="true">↓</span></button>}
      </div>
      {ordered.length === 0 ? (
        <div className="panel empty-state"><span className="empty-icon" aria-hidden="true">⌁</span><p>{t("noRequests", lang)}</p></div>
      ) : (
        <>
          <div className="request-cards">
            {ordered.map((request) => (
              <article className="panel request-card" key={request.id}>
                <div className="request-card-heading">
                  <div><h2>{request.name}</h2><a href={`tel:${request.phone}`}>{request.phone}</a></div>
                  <span className={`status-pill status-${request.status}`}>{t(statusKeys[request.status], lang)}</span>
                </div>
                <dl className="request-details">
                  <div><dt>{t("serviceLabel", lang)}</dt><dd>{serviceLabel(request.serviceId, lang)}</dd></div>
                  <div><dt>{t("quantityLabel", lang)}</dt><dd>{displayQuantity(request, lang)}</dd></div>
                  <div><dt>{t("town", lang)}</dt><dd>{townLabel(request.town, lang)}</dd></div>
                  <div><dt>{t("dateLabel", lang)}</dt><dd>{request.preferredDate}</dd></div>
                </dl>
                <p className="request-total">{formatFjd(request.total, lang)}</p>
                {requestActions(request)}
              </article>
            ))}
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th scope="col">{t("customer", lang)}</th><th scope="col">{t("serviceLabel", lang)}</th>
                <th scope="col">{t("quantityLabel", lang)}</th><th scope="col">{t("town", lang)}</th>
                <th scope="col">{t("dateLabel", lang)}</th><th scope="col">{t("totalLabel", lang)}</th>
                <th scope="col">{t("statusLabel", lang)}</th><th scope="col">{t("actions", lang)}</th>
              </tr></thead>
              <tbody>{ordered.map((request) => <tr key={request.id}>
                <td><strong>{request.name}</strong><a className="table-phone" href={`tel:${request.phone}`}>{request.phone}</a></td>
                <td>{serviceLabel(request.serviceId, lang)}</td>
                <td>{displayQuantity(request, lang)}</td>
                <td>{townLabel(request.town, lang)}</td>
                <td>{request.preferredDate}</td>
                <td><strong>{formatFjd(request.total, lang)}</strong></td>
                <td><span className={`status-pill status-${request.status}`}>{t(statusKeys[request.status], lang)}</span></td>
                <td>{requestActions(request)}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
