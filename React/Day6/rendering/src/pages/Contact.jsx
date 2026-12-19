import { useNavigate } from "react-router-dom"

const Contact = () => {

    const navigate = useNavigate()

    return (
        <>
            <h1>Contact Page</h1>

            <button onClick={() => navigate(1)}
                style={{ margin: "10px", padding: "10px", cursor: "pointer" }}>
                Next
            </button>

            <button onClick={() => navigate(-1)}
                style={{ margin: "10px", padding: "10px", cursor: "pointer" }}>
                Back
            </button>
        </>
    )
}

export default Contact