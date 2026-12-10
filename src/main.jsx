import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import "./journey.css";
import "./theatre.css";
import "./evening.css";
import "./safari.css";
import "./focus.css";
import "./garden.css";
import "./souvenirs.css";
import "./music.css";
import "./finale.css";

createRoot(document.getElementById("root")).render(<React.StrictMode><App/></React.StrictMode>);
if(import.meta.env.PROD&&"serviceWorker" in navigator) {
  window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(error=>console.info("Offline installation is unavailable.",error)));
}
