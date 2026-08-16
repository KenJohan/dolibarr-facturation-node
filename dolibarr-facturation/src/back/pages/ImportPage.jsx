import {
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Receipt,
  UploadCloud,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { importInvoicesWithLines } from "../services/invoiceService";
import { importPayments } from "../services/paymentService";
import { getOrCreateThirdparty } from "../services/thirdpartyService";
import { parseCsvFile } from "../utils/csvParser";

const STEPS = [
  { key: "clients", label: "Clients", icon: Users },
  { key: "invoices", label: "Factures & lignes", icon: Receipt },
  { key: "payments", label: "Paiements", icon: Wallet },
];

export default function ImportPage() {
  const [facturesFile, setFacturesFile] = useState(null);
  const [detailsFile, setDetailsFile] = useState(null);
  const [paymentsFile, setPaymentsFile] = useState(null);

  const [isImporting, setIsImporting] = useState(false);
  const [currentStep, setCurrentStep] = useState(null);
  const [report, setReport] = useState([]);
  const [globalError, setGlobalError] = useState(null);

  const canImport =
    Boolean(facturesFile) &&
    Boolean(detailsFile) &&
    Boolean(paymentsFile) &&
    !isImporting;

  const currentStepIndex = STEPS.findIndex((s) => s.key === currentStep);

  const handleImport = async () => {
    setIsImporting(true);
    setGlobalError(null);
    setReport([]);

    try {
      const facturesCsv = await parseCsvFile(facturesFile);
      const detailsCsv = await parseCsvFile(detailsFile);
      const paymentsCsv = await parseCsvFile(paymentsFile);

      // ---- 1. Clients (dédupliqués à partir du fichier factures) ----
      setCurrentStep("clients");

      const uniqueClients = {};
      for (const facture of facturesCsv) {
        if (facture.code_client && !uniqueClients[facture.code_client]) {
          uniqueClients[facture.code_client] = facture.nom_client;
        }
      }

      const thirdpartyMap = {};
      for (const [code_client, nom_client] of Object.entries(
        uniqueClients
      )) {
        thirdpartyMap[code_client] = await getOrCreateThirdparty({
          code_client,
          nom_client,
        });
      }

      // ---- 2. Factures + lignes de détail ----
      setCurrentStep("invoices");

      const { invoiceMap, detailMap, report: invoiceReport } =
        await importInvoicesWithLines(facturesCsv, detailsCsv, thirdpartyMap);

      // ---- 3. Paiements ----
      setCurrentStep("payments");

      await importPayments(paymentsCsv, invoiceMap, detailMap);

      setReport(invoiceReport);
    } catch (error) {
      console.error("Erreur import :", error);
      setGlobalError(
        error.response?.data?.error?.message ||
          error.message ||
          "Une erreur est survenue pendant l'import."
      );
    } finally {
      setIsImporting(false);
      setCurrentStep(null);
    }
  };

  const successCount = report.filter((r) => r.status === "success").length;
  const errorCount = report.filter((r) => r.status === "error").length;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <UploadCloud className="w-6 h-6 text-primary" />
          Import Dolibarr
        </h1>
        <p className="text-base-content/60 mt-1">
          Importe tes factures, lignes de détail et paiements à partir de 3
          fichiers CSV.
        </p>
      </div>

      <div className="grid gap-4 mb-6">
        <FileField
          icon={Receipt}
          label="Fichier factures"
          hint="num_facture · code_client · nom_client · date_facture · date_limite_reglement"
          file={facturesFile}
          onChange={setFacturesFile}
          disabled={isImporting}
        />
        <FileField
          icon={FileSpreadsheet}
          label="Fichier détail des factures"
          hint="ref_detail · num_facture · ref_produit · produit · quantite · pu_hors_Taxe · taxe · remise"
          file={detailsFile}
          onChange={setDetailsFile}
          disabled={isImporting}
        />



        <FileField
          icon={Wallet}
          label="Fichier paiements"
          hint="num_facture · date_reglement · montant · caisse"
          file={paymentsFile}
          onChange={setPaymentsFile}
          disabled={isImporting}
        />
      </div>

      <button
        type="button"
        className="btn btn-primary w-full"
        onClick={handleImport}
        disabled={!canImport}
      >
        {isImporting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Import en cours…
          </>
        ) : (
          "Lancer l'import"
        )}
      </button>

      {isImporting && (
        <ul className="steps steps-vertical sm:steps-horizontal w-full mt-8">
          {STEPS.map((step, index) => (
            <li
              key={step.key}
              className={`step ${
                index <= currentStepIndex ? "step-primary" : ""
              }`}
            >
              {step.label}
            </li>
          ))}
        </ul>
      )}

      {globalError && (
        <div className="alert alert-error mt-6">
          <XCircle className="w-5 h-5" />
          <span>{globalError}</span>
        </div>
      )}

      {report.length > 0 && (
        <div className="mt-8">
          <div className="flex gap-4 mb-4">
            <div className="badge badge-success gap-1 py-3">
              <CheckCircle2 className="w-4 h-4" />
              {successCount} importée(s)
            </div>
            {errorCount > 0 && (
              <div className="badge badge-error gap-1 py-3">
                <XCircle className="w-4 h-4" />
                {errorCount} en erreur
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="table table-zebra">
              <thead>
                <tr>
                  <th>Facture</th>
                  <th>Statut</th>
                  <th>Détail</th>
                </tr>
              </thead>
              <tbody>
                {report.map((r, index) => (
                  <tr key={`${r.ref ?? "sans-ref"}-${index}`}>
                    <td className="font-medium">{r.ref}</td>
                    <td>
                      {r.status === "success" ? (
                        <span className="badge badge-success badge-sm">
                          OK
                        </span>
                      ) : (
                        <span className="badge badge-error badge-sm">
                          Erreur
                        </span>
                      )}
                    </td>
                    <td className="text-sm text-base-content/70">
                      {r.status === "success"
                        ? `id ${r.invoiceId} · ${r.lignes} ligne(s)`
                        : r.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function FileField({ icon: Icon, label, hint, file, onChange, disabled }) {
  return (
    <div className="card bg-base-100 border border-base-300">
      <div className="card-body p-4 gap-2">
        <label className="flex items-center gap-2 font-semibold text-sm">
          <Icon className="w-4 h-4 text-primary" />
          {label}
        </label>
        <p className="text-xs text-base-content/50">
          Colonnes attendues : {hint}
        </p>
        <input
          type="file"
          accept=".csv"
          disabled={disabled}
          onChange={(e) => onChange(e.target.files?.[0] || null)}
          className="file-input file-input-bordered file-input-sm w-full mt-1"
        />
        {file && (
          <span className="text-xs text-success font-medium">
            {file.name}
          </span>
        )}
      </div>
    </div>
  );
}