import { useEffect, useState } from "react";

import {
    createDiscountRule,
    deleteDiscountRule,
    getDiscountRules,
    updateDiscountRule
} from "../services/discountRuleService";


import DiscountRuleForm from "../components/DiscountRuleForm";


export default function DiscountRulesPage() {


    const [rules, setRules] = useState([]);
    const [selected, setSelected] = useState(null);
    const [showForm, setShowForm] = useState(false);



    async function load() {

        const data = await getDiscountRules();

        setRules(data);

    }


    useEffect(() => {
        load();
    }, []);



    async function save(data) {

        if (selected) {

            await updateDiscountRule(
                selected.id,
                data
            );

        } else {

            await createDiscountRule(data);

        }


        setSelected(null);
        setShowForm(false);

        load();

    }



    async function removeRule(id) {

        if (confirm("Supprimer cette règle ?")) {

            await deleteDiscountRule(id);

            load();

        }

    }



    return (

        <div className="p-6 space-y-6">


            <div className="flex justify-between">

                <h1 className="text-2xl font-bold">
                    Configuration des remises
                </h1>


                <button
                    className="btn btn-primary"
                    onClick={() => {
                        setSelected(null);
                        setShowForm(true);
                    }}
                >
                    + Ajouter
                </button>

            </div>



            <div className="overflow-x-auto">

                <table className="table table-zebra">

                    <thead>
                        <tr>
                            <th>Nom</th>
                            <th>Min jours</th>
                            <th>Max jours</th>
                            <th>Remise</th>
                            <th></th>
                        </tr>
                    </thead>


                    <tbody>

                        {
                            rules.map(rule => (

                                <tr key={rule.id}>

                                    <td>{rule.label}</td>

                                    <td>{rule.min_days}</td>

                                    <td>
                                        {
                                            rule.max_days === null
                                                ? "∞"
                                                : rule.max_days
                                        }
                                    </td>


                                    <td>
                                        {rule.discount_percent} %
                                    </td>


                                    <td className="space-x-2">


                                        <button
                                            className="btn btn-sm"
                                            onClick={() => {
                                                setSelected(rule);
                                                setShowForm(true);
                                            }}
                                        >
                                            Modifier
                                        </button>


                                        <button
                                            className="btn btn-sm btn-error"
                                            onClick={() => removeRule(rule.id)}
                                        >
                                            Supprimer
                                        </button>


                                    </td>


                                </tr>

                            ))
                        }


                    </tbody>

                </table>

            </div>



            {
                showForm &&
                <DiscountRuleForm
                    rule={selected}
                    onSave={save}
                    onCancel={() => {
                        setShowForm(false);
                        setSelected(null);
                    }}
                />
            }



        </div>

    );


}