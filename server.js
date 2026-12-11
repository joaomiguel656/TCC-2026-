
import "dotenv/config";
import app from "./src/app.js";

const PORT = process.env.PORT || 5050;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
