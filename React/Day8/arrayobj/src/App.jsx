
// import {useState} from "react";
// const App = () => {

// const [fruits, setFruits] = useState([
//   "Apple", "Mango", "Banana"
// ]);

// const [total,setTotal]=useState("")

// const Adding = ()=>{
//   const copy = [...fruits,"apple r"]

//   setFruits(copy)

//   setFruits((p)=>[...p,"pineapple"])

// }
// const Update=()=>{

//   const arr=[...fruits]
// const arr1=arr.map((e,i)=>i==1?"Riswana":e)

// setFruits((p)=>arr.map((e,i)=>i==2?"Safrosh":e))

// // setFruits(arr1)
  
// }
// const Delete=()=>{

//   const arr2=[...fruits]
//   const arr3=arr2.filter((e,i)=>i!==1)
//   setFruits(arr3)
// }

// const Totala=()=>{

//   const copy=[...fruits]
//   const apple=copy.length
//   setTotal(apple)
// }




//   return (
//     <>
// <div>
//   {fruits.map((e,i)=>(
//     <div key={i}>
//       <p>{e}</p>
//     </div>
//   ))}
// </div>


// <button onClick={Adding}>Add-fruits</button>
// <button onClick={Update}>Update fruits</button>
// <button onClick={Delete}>Delete</button>
// <button onClick={Totala}>Total</button>

// <h1>{total}</h1>
//     </>
//   )
// }




// export default App



// import {useState} from "react";
// const App = () => {

//   const [numbers, setNumbers] = useState([
//   10, 20, 30, 40, 50
// ]);

//   return (
// <>


// </>
//   )
// }

// export default App



// object 

// Task - 04 


import {useState} from "react";
const App = () => {

  const [user, setUser] = useState({
  name: "Bala",
  age: 22,
  city: "Chennai"
});
// email
const add =()=>{
  const copy = {...user,Email:"riswana@gmail.com"}
  // setUser(copy)

  // mothed 2

  setUser((p)=>({...p,Email:"riswana@gmail.com"}))
}
  return (

    <>

    <div>
      <p>Name:{user.name}</p>
      <p>Age:{user.age}</p>
      <p>City:{user.city}</p>
      {user.Email && <p>Email:{user.Email}</p>}
    </div>

    <button onClick={add}>Add Email</button>
    
    
    </>

  )
}

export default App


