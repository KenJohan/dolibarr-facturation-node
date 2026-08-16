import { useState } from "react";


export default function DiscountRuleForm({
    rule,
    onSave,
    onCancel
}) {

    const [form,setForm] = useState(
        rule || {
            label:"",
            min_days:0,
            max_days:"",
            discount_percent:0
        }
    );


    function change(e){

        setForm({
            ...form,
            [e.target.name]:e.target.value
        });

    }


    function submit(e){

        e.preventDefault();

        onSave({
            ...form,
            min_days:Number(form.min_days),
            max_days:
                form.max_days === ""
                ? null
                : Number(form.max_days),
            discount_percent:
                Number(form.discount_percent)
        });

    }


    return (

<form
className="card bg-base-100 shadow p-5 space-y-3"
onSubmit={submit}
>

<h2 className="text-xl font-bold">
{rule ? "Modifier remise":"Nouvelle remise"}
</h2>


<input
className="input input-bordered"
name="label"
placeholder="Nom"
value={form.label}
onChange={change}
/>


<input
className="input input-bordered"
type="number"
name="min_days"
placeholder="Jour minimum"
value={form.min_days}
onChange={change}
/>


<input
className="input input-bordered"
type="number"
name="max_days"
placeholder="Jour maximum (vide = illimité)"
value={form.max_days ?? ""}
onChange={change}
/>


<input
className="input input-bordered"
type="number"
name="discount_percent"
placeholder="Remise %"
value={form.discount_percent}
onChange={change}
/>



<div className="flex gap-2">

<button className="btn btn-primary">
Enregistrer
</button>


<button
type="button"
className="btn"
onClick={onCancel}
>
Annuler
</button>

</div>


</form>

    );
}