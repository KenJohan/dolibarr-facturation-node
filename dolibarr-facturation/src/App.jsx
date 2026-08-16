import { BrowserRouter, Route, Routes } from "react-router-dom";
import MainLayout from "./back/components/MainLayout";
import ProtectedRoute from "./back/components/ProtectedRoute";
import PasswordPage from "./back/pages/auth/PasswordPage";
import Dashboard from "./back/pages/Dashboard";
import DiscountRulesPage from "./back/pages/DiscountRulesPage";
import ImportPage from "./back/pages/ImportPage";
import RemboursementList from "./back/pages/RemboursementList";
import ResetAllPage from "./back/pages/ResetAllPage";
import MainLayoutFront from "./front/components/MainLayoutFront";
import CartPage from "./front/pages/CartPage";
import CheckoutPage from "./front/pages/CheckoutPage";
import EditInvoicePage from "./front/pages/EditInvoicePage";
import FrontHomePage from "./front/pages/FrontHomePage";
import FrontLoginPage from "./front/pages/FrontLoginPage";
import InvoicePaymentPage from "./front/pages/InvoicePaymentPage";
import InvoicesPage from "./front/pages/InvoicesPage";
import LogoutPage from "./front/pages/LogoutPage";
import MyInvoicesPage from "./front/pages/MyInvoicesPage";
import PaiementRecurentePage from "./front/pages/PaiementRecurentePage";
import PaiementRecurentePlusieursPage from "./front/pages/PaiementRecurentePlusieursPage";
import PaymentSuccess from "./front/pages/PaymentSuccess";
import ValidProductPage from "./front/pages/ValidProductPage";
// import LogoutPage from "./front/pages/LogOutPage";
// import ResetAllPage from "./pages/ResetAllPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<PasswordPage />}
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >


          <Route path="reset" element={<ResetAllPage />} />

          <Route path="dashboard" element={<Dashboard />} />


          <Route path="remises" element={<DiscountRulesPage />} />


          <Route path="import" element={<ImportPage />} />



        </Route>


        <Route
          path="/front"
          element={
              <MainLayoutFront />
          }
        >


          {/* <Route path="reset" element={<ResetAllPage />} />

          <Route path="dashboard" element={<Dashboard />} />


          <Route path="remises" element={<DiscountRulesPage />} />


          <Route path="import" element={<ImportPage />} /> */}

          <Route
            path="login"
            element={<FrontLoginPage />}
        />

        <Route
            path=""
            element={<FrontHomePage />}
        />

        <Route
            path="cart"
            element={<CartPage  />}
        />


        <Route
            path="car/valid"
            element={<ValidProductPage  />}
        />

        <Route
            path="checkout"
            element={<CheckoutPage  />}
        />

        <Route
            path="logout"
            element={<LogoutPage  />}
        />

        <Route
            path="invoices"
            element={<MyInvoicesPage />}
        />


        <Route
            path="les-factures"
            element={<InvoicesPage />}
        />

        <Route
            path="paiements"
            element={<PaiementRecurentePage />}
        />

        <Route
            path="remboursement"
            element={<RemboursementList />}
        />


        <Route
            path="paiements-par-plusieurs"
            element={<PaiementRecurentePlusieursPage />}
        />

        <Route
            path="payment-success/:id"
            element={<PaymentSuccess   />}
            />

        <Route
          path="invoices/:id/pay"
          element={<InvoicePaymentPage />}
        />


        <Route path="invoices/:id/edit" element={<EditInvoicePage />} />





        </Route>

      </Routes>
    </BrowserRouter>
  );
}