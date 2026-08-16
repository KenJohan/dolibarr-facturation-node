import {
    CheckCircle
} from "lucide-react";

export default function PaymentSuccess() {

    return (
        <div className="
            min-h-screen
            flex
            items-center
            justify-center
            bg-base-200
            ">

            <div className="
                card
                bg-base-100
                shadow-xl
                p-10
                text-center
                ">

                <CheckCircle
                    size={60}
                    className="mx-auto text-success"
                />

                <h1 className="
                    text-3xl
                    font-bold
                    mt-5
                    ">
                    Commande validée
                </h1>
                <p className="mt-3">
                    Votre facture a été créée.
                </p>
            </div>

        </div>

    );

}