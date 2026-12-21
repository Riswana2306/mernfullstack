
import {useState} from "react";
const App = () => {

const [fruits, setFruits] = useState([
  "Apple", "Mango", "Banana"
]);

const Adding = ()=>{
  const copy = [...fruits,"apple r"]

  setFruits(copy)

  setFruits((p)=>[...p,"pineapple"])

}
const Update=()=>{

  const arr=[...fruits]
const arr1=arr.map((e,i)=>i==1?"Riswana":e)

setFruits((p)=>arr.map((e,i)=>i==2?"Safrosh":e))

// setFruits(arr1)
  
}
const Delete=()=>{

  const arr2=[...fruits]
  const arr3=arr2.filter((e,i)=>i!==1)
  setFruits(arr3)
}

const Total=()=>{

  const copy=[...fruits]
  const apple=copy.length
  setFruits(apple)
}




  return (
    <>
<div>
  {fruits.map((e,i)=>(
    <div key={i}>
      <p>{e}</p>
    </div>
  ))}
</div>


<button onClick={Adding}>Add-fruits</button>
<button onClick={Update}>Update fruits</button>
<button onClick={Delete}>Delete</button>
<button onClick={Total}>Total</button>
    </>
  )
}

export default App
