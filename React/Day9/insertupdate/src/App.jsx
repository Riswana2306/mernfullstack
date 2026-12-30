import { useState } from "react"

const App =()=>{
const [data,setData]=useState("")
const [input,setInput]=useState([])
const [edit,setEdit]=useState(null)


const handle=(e)=>{
  setData(e.target.value)
}
 const click=(e)=>{



const apple=[...input,data]
setInput(apple)
setData("")


}
const updating=()=>{
  setInput((p)=>[...p].map((e,i)=>i==edit?data:e))

  setData("")
  setEdit(null)

}
const editing = (user,item)=>{

  setData(user)
  setEdit(item)




}
const deleteing = (t)=>{
  const one =input.filter((e,i)=>i!==t);

setInput(one)
}

  return(<>
  
  
<input type="Text" name="username" placeholder="Enter  FruitName  " onChange={handle} value={data}/>

{/* <input type="email" name="useremail" placeholder="Enter Your Email" onChange={handle} value={data}/>
<input type="password" name="userpassword" placeholder="Enter Your password" onChange={handle} value={data}/> 
<button onClick={click}>Submmit</button> */}

{edit==null?<button onClick={click}>Submmit</button>:<button onClick={updating}>update</button>}





  <div>
 {input.map((e,i)=>(
    <>
  <p key={i}>
{e}
  </p>

  <button onClick={()=>{editing(e,i)}}>edit</button>
 <button onClick={()=>{deleteing(i)}}>delete</button>
 </>
 ))}


  </div>
  
  
  
  </>)

}
export default App