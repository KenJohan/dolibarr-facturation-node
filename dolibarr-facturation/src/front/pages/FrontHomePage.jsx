import { Check, Package, ShoppingCart } from "lucide-react";
import { useContext, useEffect, useState } from "react";

import { getInvoices } from "../../back/services/invoiceService";
import { getProducts } from "../../back/services/productService";
import CartButton from "../components/CartButton";
import { CartContext } from "../context/CartContext";

const formatMontant = (value) => {
  return (
    new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0) + " Ar"
  );
};

export default function FrontHomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { addToCart } = useContext(CartContext);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setLoading(true);

      const rawProducts = await getProducts();
      const rawInvoices = await getInvoices();

      const productList = Array.isArray(rawProducts)
        ? rawProducts
        : rawProducts?.data || [];
      const invoiceList = Array.isArray(rawInvoices)
        ? rawInvoices
        : rawInvoices?.data || [];

      setInvoices(invoiceList);

      // Historique des prix pratiqués par produit (via les lignes de factures)
      // Historique des couples {prix, tva} pratiqués par produit (via les lignes de factures)
        const mapPriceOptions = {};
        invoiceList.forEach((inv) => {
          (inv.lines || []).forEach((line) => {
            if (!line.fk_product) return;

            const price = Number(line.subprice);
            const tva = Number(line.tva_tx ?? 0); // le taux réellement facturé pour CE prix

            if (!mapPriceOptions[line.fk_product]) {
              mapPriceOptions[line.fk_product] = [];
            }

            // dédoublonnage par prix : un prix donné = un seul taux associé
            const exists = mapPriceOptions[line.fk_product].some(
              (opt) => opt.price === price
            );
            if (!exists) {
              mapPriceOptions[line.fk_product].push({ price, tva });
            }
          });
        });

      // Enrichissement des produits SANS muter les objets d'origine
      const enrichedProducts = productList.map((product) => {
        const priceOptions = (
          mapPriceOptions[product.id] ?? [
            { price: Number(product.price), tva: Number(product.tva ?? 20) },
          ]
        ).sort((a, b) => a.price - b.price);

        return {
          ...product,
          priceOptions,                        // [{ price, tva }, ...]
          selectedPrice: priceOptions[0].price,
          selectedTva: priceOptions[0].tva,    // ⚠️ couplé dès le départ
          discount: 0,
          remise_par_produit: 0,
          qty: 1,
          showOptions: false,
        };
      });

      setProducts(enrichedProducts);
    } catch (err) {
      console.error("Erreur chargement produits", err);
      setError("Impossible de charger les produits.");
    } finally {
      setLoading(false);
    }
  }

  function updateProduct(id, patch) {
    setProducts((old) =>
      old.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  }

  function toggleOptions(product) {
    updateProduct(product.id, { showOptions: !product.showOptions });
  }

  function confirmAddToCart(product) {
  addToCart({
    id: product.id,
    ref: product.ref,
    label: product.label,
    price: product.selectedPrice,
    qty: product.qty,
    tva: product.selectedTva,           // ⚠️ plus le paramètre externe tauxTva
    remise_par_produit: product.remise_par_produit,
  });

  updateProduct(product.id, {
    showOptions: false,
    qty: 1,
    remise_par_produit: 0,
  });
}

  if (loading) {
    return (
      <div className="flex justify-center mt-10">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  return (
    <div className="min-h-screen bg-base-200 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Nos produits</h1>
          <p className="text-gray-500">Choisissez vos produits</p>
        </div>
        <CartButton />
      </div>

      {/* Liste produits */}
      <div
        className="
          grid
          grid-cols-1
          md:grid-cols-3
          lg:grid-cols-4
          gap-6
        "
      >
        {products.map((product) => {

        const highestPriceOption =
          product.priceOptions.reduce(
            (max, option) =>
              option.price > max.price ? option : max,
            product.priceOptions[0]
          );

        const prixHT = Number(highestPriceOption?.price || 0);
        const tauxTva = Number(highestPriceOption?.tva || 0);

        const prixTTC =
          prixHT * (1 + tauxTva / 100);

          return (
            <div key={product.id} className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <div className="flex justify-center">
                  <Package size={50} className="text-primary" />
                </div>

                <h2 className="card-title">{product.label}</h2>

                <p className="text-sm text-gray-500">
                  Référence : {product.ref}
                </p>

                <p className="text-xl font-bold">
                  {formatMontant(prixTTC)}{" "}
                  <span className="text-sm font-normal text-gray-500">
                    TTC
                  </span>
                </p>


{/* je veux ici afficher le plus eleve des prix dans historiques s */}
                <p className="text-xs text-gray-500">
                  {formatMontant(prixHT)} HT{" · "}
                  TVA {tauxTva} %
                </p>

                {/* Panneau d'options, caché tant que showOptions est false */}
                {product.showOptions && (
                  <div className="flex flex-col gap-2 mt-2 animate-fadeIn">
                    <label className="text-xs text-gray-500">
                      Prix
                      <select
                        className="select select-bordered select-sm w-full mt-1"
                        value={product.selectedPrice}
                        onChange={(e) => {
                          const value = Number(e.target.value);
                          const option = product.priceOptions.find((o) => o.price === value);

                          updateProduct(product.id, {
                            selectedPrice: option.price,
                            selectedTva: option.tva,   // ⚠️ jamais mis à jour séparément
                          });
                        }}
                      >
                        {product.priceOptions.map((option) => (
                          <option key={option.price} value={option.price}>
                            {option.price} Ar (TVA {option.tva} %)
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="text-xs text-gray-500">
                      Quantité
                      <input
                        type="number"
                        min={1}
                        className="input input-bordered input-sm w-full mt-1"
                        value={product.qty}
                        onChange={(e) => {
                          const qty = Number(e.target.value);
                          updateProduct(product.id, { qty });
                        }}
                      />
                    </label>

                    <label className="text-xs text-gray-500">
                      Remise
                      <input
                        type="number"
                        min={0}
                        placeholder="remise"
                        className="input input-bordered input-sm w-full mt-1"
                        value={product.remise_par_produit}
                        onChange={(e) => {
                          const remise_par_produit = Number(e.target.value);
                          updateProduct(product.id, { remise_par_produit });
                        }}
                      />
                    </label>
                  </div>
                )}








                <div className="card-actions justify-end mt-4">
                  <button
                    className="btn btn-primary w-full"
                    onClick={() =>
                      product.showOptions
                        ? confirmAddToCart(product)   // plus besoin de passer tauxTva
                        : toggleOptions(product)
                    }
                  >
                    {product.showOptions ? (
                      <>
                        <Check size={18} />
                        Confirmer
                      </>
                    ) : (
                      <>
                        <ShoppingCart size={18} />
                        Ajouter au panier
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}