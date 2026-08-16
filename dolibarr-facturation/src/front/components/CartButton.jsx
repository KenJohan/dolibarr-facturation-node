import {
    ShoppingCart
} from "lucide-react";

import {
    useContext
} from "react";

import {
    useNavigate
} from "react-router-dom";

import {
    CartContext
} from "../context/CartContext";


export default function CartButton() {

  const navigate = useNavigate();


  const {
    count
  } = useContext(CartContext);



  return (

    <button
      className="btn btn-primary btn-circle"
      onClick={() => navigate("/front/cart")}
    >

      <div className="indicator">

        <ShoppingCart size={22}/>


        {
          count > 0 &&

          <span className="indicator-item badge badge-secondary">

            {count}

          </span>

        }


      </div>

    </button>

  );

}