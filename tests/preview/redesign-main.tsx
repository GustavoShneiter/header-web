import {createRoot} from "react-dom/client";
import "../../app/globals.css";
import "../../app/home-week-refinement.css";
import Prototype,{Gallery} from "../../prototypes/redesign/Prototype";
const params=new URLSearchParams(location.search);
const screen=params.get("screen")||"overview";
const theme=params.get("theme")==="light"?"light":"dark";
createRoot(document.getElementById("root")!).render(params.has("gallery")?<Gallery initialTheme={theme}/>:<Prototype initialScreen={screen} initialTheme={theme} phone={params.has("phone")} embedded={params.has("embed")} empty={params.has("empty")}/>);
