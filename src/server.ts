import "dotenv/config";
import app from "./app";

const port = Number(process.env.PORT) || 5000;

app.listen(port, () => {
  console.log(`EventHive server running on port ${port}`);
});

export default app;
