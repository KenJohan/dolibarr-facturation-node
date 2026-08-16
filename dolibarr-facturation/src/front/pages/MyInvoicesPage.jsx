import {
  ArrowLeft,
  Calendar,
  FileText
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import { getClientInvoices } from "../../back/services/invoiceService";

const formatMoney = (n) =>
  new Intl.NumberFormat("fr-FR").format(Number(n)) + " Ar";

const formatDate = (timestamp) => {
  if (!timestamp) return "";

  return new Date(timestamp * 1000)
    .toLocaleDateString("fr-FR");
};

export default function MyInvoicesPage() {

  const navigate = useNavigate();

  const [loading,setLoading] = useState(true);
  const [invoices,setInvoices] = useState([]);

  useEffect(()=>{

    load();

  },[]);

  async function load(){

    const client = JSON.parse(
      localStorage.getItem("front_client")
    );

    if(!client){

      navigate("/front/login");

      return;
    }

    const data = await getClientInvoices(client.id);

    setInvoices(data);

    setLoading(false);

  }

  if(loading){

    return (
      <div className="flex justify-center mt-20">
        <span className="loading loading-spinner loading-lg"/>
      </div>
    );

  }

  return (

    <div className="max-w-6xl mx-auto p-6">

      <button
        className="btn btn-outline mb-5"
        onClick={()=>navigate("/front")}
      >

        <ArrowLeft size={18}/>

        Retour

      </button>

      <h1 className="text-3xl font-bold mb-6">

        <FileText className="inline mr-2"/>

        Mes factures

      </h1>

      <div className="overflow-x-auto">

        <table className="table table-zebra">

          <thead>

            <tr>
                <th>Référence</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payé</th>
                <th>Reste</th>
                <th>Etat</th>
                <th>Action</th>
            </tr>

          </thead>

          <tbody>

            {invoices.map(inv=>(

              <tr key={inv.id}>

                <td>

                  {inv.ref}

                </td>

                <td>

                  <Calendar
                    size={16}
                    className="inline mr-2"
                  />

                  {formatDate(inv.date)}

                </td>

                <td>

                  {formatMoney(inv.total_ttc)}

                </td>

                <td>

                  {formatMoney(inv.totalpaid)}

                </td>

                <td>

                  {formatMoney(inv.remaintopay)}

                </td>

                <td>

                  {Number(inv.paye)===1 ? (

                    <span className="badge badge-success">

                      Payée

                    </span>

                  ) : (

                    <span className="badge badge-warning">

                      En attente

                    </span>

                  )}

                </td>

                <td>
                  <Link
                      to={`/front/invoices/${inv.id}/pay`}
                      className="btn btn-primary btn-sm"
                  >
                      Payer
                  </Link>


                  {Number(inv.totalpaid) === 0 && (

                      <Link
                          to={`/front/invoices/${inv.id}/edit`}
                          className="btn btn-outline btn-sm"
                      >
                          Modifier
                      </Link>

                    )}
                </td>


                {/* <td>
                  <div className="flex gap-2">

                    <Link
                        to={`/front/invoices/${inv.id}/pay`}
                        className="btn btn-primary btn-sm"
                    >
                        Payer
                    </Link>

                    

                  </div>
                </td> */}

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </div>

  );

}