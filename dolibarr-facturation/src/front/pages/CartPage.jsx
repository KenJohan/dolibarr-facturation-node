import { useContext } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingCart,
  Trash2
} from "lucide-react";

import { CartContext } from "../context/CartContext";




const formatMontant = (value) => {

  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0) + " Ar";

};

export default function CartPage() {
  const navigate = useNavigate();
  const {

    cart,
    total,
    increase,
    decrease,
    remove,
    clearCart

  } = useContext(CartContext);

  /*
      Détail TVA + remise par ligne + récap
      (item.tva : taux en %, défaut 20 comme dans orderService.js / CheckoutPage.jsx)
      (item.remise_par_produit : taux de remise en %, défaut 0)

      Ordre de calcul légal (France) :
      Prix brut HT -> Remise -> HT net -> TVA -> TTC
  */
  const cartWithTva = cart.map(item => {
    const tauxTva = item.tva ?? 20;
    const tauxRemise = item.remise_par_produit ?? 0;

    const montantBrutHT = item.price * item.qty;
    const montantRemise = montantBrutHT * tauxRemise / 100;
    const montantHT = montantBrutHT - montantRemise;

    const montantTva = montantHT * tauxTva / 100;
    const montantTTC = montantHT + montantTva;

    return {
      ...item,
      tauxTva,
      tauxRemise,
      montantBrutHT,
      montantRemise,
      montantHT,
      montantTva,
      montantTTC
    };
  });

  const totalBrutHTGlobal =
    cartWithTva.reduce(
      (sum, item) => sum + item.montantBrutHT,
      0
    );

  const totalRemiseGlobal =
    cartWithTva.reduce(
      (sum, item) => sum + item.montantRemise,
      0
    );

  const totalTvaGlobal =
    cartWithTva.reduce(
      (sum, item) => sum + item.montantTva,
      0
    );

  const totalHTGlobal = totalBrutHTGlobal - totalRemiseGlobal;

  const totalTTCGlobal = totalHTGlobal + totalTvaGlobal;

  if (cart.length === 0) {

    return (

      <div className="min-h-screen bg-base-200 p-6">
        <div className="
          card
          bg-base-100
          shadow-xl
          max-w-xl
          mx-auto
          mt-10
        ">

          <div className="card-body items-center text-center">
            <ShoppingCart size={60} />
            <h2 className="card-title">

              Votre panier est vide

            </h2>
            <button

              className="btn btn-primary"

              onClick={() => navigate("/front")}

            >

              Retour aux produits

            </button>
          </div>

        </div>
      </div>

    );

  }

  return (

    <div className="min-h-screen bg-base-200 p-6">
      <div className="
        max-w-5xl
        mx-auto
      ">




        {/* Header */}

        <div className="
          flex
          justify-between
          items-center
          mb-6
        ">
          <h1 className="text-3xl font-bold">

            Mon panier

          </h1>

          <button

            className="btn btn-error btn-sm"

            onClick={clearCart}

          >

            Vider le panier

          </button>
        </div>
        {/* Produits */}

        <div className="space-y-4">
          {
            cartWithTva.map(item => (
              <div

                key={item.cartItemId}

                className="
                  card
                  bg-base-100
                  shadow
                "

              >
                <div className="
                  card-body
                  flex-row
                  justify-between
                  items-center
                ">

                  {/* Informations */}

                  <div>
                    <h2 className="font-bold text-lg">

                      {item.label}

                    </h2>

                    <p className="text-sm text-gray-500">

                      Référence : {item.ref}

                    </p>
                    <p>

                      {formatMontant(item.price)} HT
                      {" "}
                      <span className="text-xs text-gray-500">

                        (TVA {item.tauxTva} %)

                      </span>

                    </p>

                    {item.tauxRemise > 0 && (
                      <p className="text-xs text-success">

                        Remise {item.tauxRemise} % : -{formatMontant(item.montantRemise)}

                      </p>
                    )}
                  </div>
                  {/* Quantité */}

                  <div className="
                    flex
                    items-center
                    gap-3
                  ">
                    <button

                      className="btn btn-circle btn-sm"

                      onClick={() => decrease(item.cartItemId)}

                    >

                      <Minus size={16} />

                    </button>

                    <span className="
                      font-bold
                      text-lg
                    ">

                      {item.qty}

                    </span>

                    <button

                      className="btn btn-circle btn-sm"

                      onClick={() => increase(item.cartItemId)}

                    >

                      <Plus size={16} />

                    </button>
                  </div>
                  {/* Sous total */}

                  <div className="text-right">
                    <p className="font-bold">

                      {formatMontant(item.montantTTC)}
                      {" "}
                      <span className="text-xs font-normal text-gray-500">
                        TTC
                      </span>

                    </p>
                    <p className="text-xs text-gray-500">

                      {formatMontant(item.montantHT)} HT

                    </p>
                    {item.tauxRemise > 0 && (
                      <p className="text-xs text-gray-400 line-through">

                        {formatMontant(item.montantBrutHT)}

                      </p>
                    )}
                    <button

                      className="
                        btn
                        btn-ghost
                        btn-sm
                        text-error
                      "

                      onClick={() => remove(item.cartItemId)}

                    >

                      <Trash2 size={18} />

                    </button>
                  </div>

                </div>
              </div>
            ))
          }
        </div>


        {/* Résumé */}

        <div className="
          card
          bg-base-100
          shadow-xl
          mt-8
        ">
          <div className="card-body">

            <div className="space-y-1 text-sm">

              <div className="flex justify-between">
                <span>Total brut HT</span>
                <span>{formatMontant(totalBrutHTGlobal)}</span>
              </div>

              {totalRemiseGlobal > 0 && (
                <div className="flex justify-between text-success">
                  <span>Total remises</span>
                  <span>-{formatMontant(totalRemiseGlobal)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Total HT net</span>
                <span>{formatMontant(totalHTGlobal)}</span>
              </div>

              <div className="flex justify-between opacity-70">
                <span>Total TVA</span>
                <span>{formatMontant(totalTvaGlobal)}</span>
              </div>

              <div className="
                flex
                justify-between
                text-xl
                font-bold
                pt-1
              ">
                <span>
                  Total TTC
                </span>
                <span>

                  {formatMontant(totalTTCGlobal)}

                </span>
              </div>

            </div>


            <div className="
              card-actions
              justify-between
              mt-5
            ">
              <button

                className="btn btn-outline"

                onClick={() => navigate("/front")}

              >

                <ArrowLeft size={18} />

                Continuer les achats

              </button>
              <button

                className="btn btn-primary"

                onClick={() => navigate("/front/checkout")}

              >

                Passer au paiement

              </button>
            </div>

          </div>
        </div>

      </div>
    </div>

  );

}