
import { useParams, useNavigate } from "react-router-dom";

const Student = () => {

    const { id } = useParams();

    const navigate = useNavigate();

    const studentId = Number(id);

    return (
        <>

            <h1>Student Details</h1>

            <h2>Student ID: {studentId}</h2>

            <button
                onClick={() => navigate(`/student/${studentId - 1}`)}
                disabled={studentId === 101}
            >
                Back
            </button>

            <button
                onClick={() => navigate(`/student/${studentId + 1}`)}
                disabled={studentId === 103}
            >
                Next
            </button>

        </>
    );
};

export default Student;
