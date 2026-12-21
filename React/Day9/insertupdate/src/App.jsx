import { useState } from "react"

const App =()=>{
  const [data,setData]=useState("")
  const [store,Setstore]=useState([])


  const click=()=>{
     Setstore([...store,data])
     setData("")
}
  
  
  return(<>
  <input onChange={(e)=>setData(e.target.value)} type="text" value={data}/>

<button onClick={click}>Add</button>
{store.map((e, index) => (
  <p key={index}>{e}</p>
))}
  
  </>)


}
export default App