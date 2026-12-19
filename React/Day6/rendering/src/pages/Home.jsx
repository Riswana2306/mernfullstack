import { useNavigate } from "react-router-dom"

const Home = () => {

    const navigate = useNavigate()

    return (
        <>
            <h1>Home Page</h1>

            <button onClick={() => navigate("/about")} style={{ margin: "10px", padding: "10px", cursor: "pointer" }}>
                Next
            </button>

            <button onClick={() => navigate(-1)}
                style={{ margin: "10px", padding: "10px", cursor: "pointer" }}>
                Back
            </button>
        </>
    )
}

export default Home