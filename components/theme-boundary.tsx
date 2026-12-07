"use client";
import {Component,type ReactNode} from "react";

/** A failed/offline package must never hide the user's workspace. */
export default class ThemeBoundary extends Component<{children:ReactNode;onUnavailable:()=>void},{failed:boolean}> {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(){this.props.onUnavailable();}
 render(){return this.state.failed?null:this.props.children;}
}
