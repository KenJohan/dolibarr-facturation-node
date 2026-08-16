import {
    useEffect,
    useState
} from "react";

import {
    CreditCard,
    Landmark
} from "lucide-react";

import {
    getBankAccounts,
    payInvoice
} from "../../back/services/paymentService";

import {
    getInvoice
} from "../../back/services/invoiceService";

import { useParams } from "react-router-dom";

export default function InvoicePaymentPage(){

    const { id } = useParams();

    const [invoice,setInvoice] = useState(null);

    const [accounts,setAccounts] = useState([]);

    const [accountId,setAccountId] = useState("");

    const [amount,setAmount] = useState("");

    const [loading,setLoading] = useState(false);

    useEffect(()=>{

        load();

    },[]);

    async function load(){

        const inv = await getInvoice(id);

            console.log("Facture :", inv);
            console.log("Total :", inv.total_ttc);
            console.log("Reste :", inv.remaintopay);

            console.log("izy", inv.date)

            setInvoice(inv);
            setAmount(Number(inv.remaintopay));

        const acc =
            await getBankAccounts();

        setAccounts(acc);

        if(acc.length){

            setAccountId(acc[0].id);
        }
    }

    async function handlePay(){

        setLoading(true);

        try{

            console.log({
                amount,
                remain: invoice.remaintopay
            });

            await payInvoice(
                invoice.id,
                Number(amount),
                Number(accountId),
                invoice.date
            );

            alert("Paiement effectué");

            load();

        }
        catch(e){

            console.error(e);

            alert("Erreur paiement");

        }

        setLoading(false);

    }

    if(!invoice){

        return (
            <div className="loading loading-spinner"/>
        );

    }

    return(

        <div className="max-w-xl mx-auto p-8">

            <div className="card bg-base-100 shadow">

                <div className="card-body">

                    <h2 className="card-title">

                        <CreditCard/>

                        Paiement facture

                    </h2>

                    <div>

                        <b>Facture :</b>

                        {invoice.ref}

                    </div>

                    <div>

                        <b>Total :</b>

                        {invoice.total_ttc} Ar

                    </div>

                    <div>

                        <b>Reste :</b>

                        {invoice.remaintopay} Ar

                    </div>

                    <label className="label">

                        Montant

                    </label>

                    <input
                        className="input input-bordered"
                        value={amount}
                        onChange={(e)=>
                            setAmount(e.target.value)
                        }
                    />

                    <label className="label mt-4">

                        <Landmark/>

                        Compte bancaire

                    </label>

                    <select
                        className="select select-bordered"

                        value={accountId}

                        onChange={(e)=>
                            setAccountId(e.target.value)
                        }
                    >

                        {

                            accounts.map(a=>

                                <option
                                    key={a.id}
                                    value={a.id}
                                >

                                    {a.label}

                                </option>

                            )

                        }

                    </select>

                    <button

                        className="btn btn-primary mt-5"

                        onClick={handlePay}

                        disabled={loading}

                    >

                        Payer

                    </button>

                </div>

            </div>

        </div>

    );

}