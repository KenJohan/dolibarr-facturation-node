import { createContext, useEffect, useState } from "react";

export const CartContext = createContext();


export function CartProvider({ children }) {

  const [cart, setCart] = useState(() => {

    const savedCart = localStorage.getItem("cart");

    return savedCart
      ? JSON.parse(savedCart)
      : [];

  });



  // Sauvegarde automatique du panier
  useEffect(() => {

    localStorage.setItem(
      "cart",
      JSON.stringify(cart)
    );

  }, [cart]);



  // Ajouter un produit
  // Un même produit avec un prix ou une TVA différente = une ligne de panier différente
  // (ex: Laptop X3 à 600 Ar/TVA 10% et Laptop X3 à 800 Ar/TVA 5% ne doivent jamais se mélanger)
  function addToCart(product) {

    const qtyToAdd = Number(product.qty ?? 1);
    const price = Number(product.price);
    const tva = Number(product.tva ?? 20);
    const remise = Number(product.remise_par_produit ?? 0);

    setCart(currentCart => {

      const existing = currentCart.find(
        item =>
          item.id === product.id &&
          item.price === price &&
          item.tva === tva
      );


      // Même produit + même prix + même TVA déjà présent -> on additionne juste la quantité
      if (existing) {

        return currentCart.map(item =>
          item.cartItemId === existing.cartItemId
            ? {
                ...item,
                qty: item.qty + qtyToAdd
              }
            : item
        );

      }


      // Nouvelle ligne (nouveau produit, ou même produit avec un prix/TVA différent)
      return [
        ...currentCart,
        {
          cartItemId: `${product.id}_${price}_${tva}`,
          id: product.id,
          ref: product.ref,
          label: product.label,
          price,
          tva,
          qty: qtyToAdd,
          remise_par_produit: remise,
        }
      ];

    });

  }



  // Augmenter quantité
  function increase(cartItemId) {

    setCart(currentCart =>
      currentCart.map(item =>
        item.cartItemId === cartItemId
          ? {
              ...item,
              qty: item.qty + 1
            }
          : item
      )
    );

  }



  // Diminuer quantité
  function decrease(cartItemId) {

    setCart(currentCart =>

      currentCart
        .map(item =>
          item.cartItemId === cartItemId
            ? {
                ...item,
                qty: item.qty - 1
              }
            : item
        )
        .filter(item => item.qty > 0)

    );

  }



  // Supprimer un produit
  function remove(cartItemId) {

    setCart(currentCart =>
      currentCart.filter(
        item => item.cartItemId !== cartItemId
      )
    );

  }



  // Vider panier
  function clearCart() {

    setCart([]);

  }



  // Total panier
  const total = cart.reduce(
    (sum, item) =>
      sum + item.price * item.qty,
    0
  );



  // Nombre total produits
  const count = cart.reduce(
    (sum, item) =>
      sum + item.qty,
    0
  );



  return (

    <CartContext.Provider
      value={{
        cart,

        total,
        count,

        addToCart,
        increase,
        decrease,
        remove,
        clearCart
      }}
    >

      {children}

    </CartContext.Provider>

  );

}