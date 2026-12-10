import { useSyncExternalStore } from "react";
import { getTouchFeedback,subscribeTouchFeedback,feel } from "../utils/haptics";

export default function TactileSwitch({checked,onChange,label,disabled=false,feedbackSetting=false}){
  const feedback=useSyncExternalStore(subscribeTouchFeedback,getTouchFeedback);
  const native=(feedback||feedbackSetting)&&"switch" in HTMLInputElement.prototype;
  return <label className="tactile-switch" data-native={native?"yes":"no"}>
    <input type="checkbox" role="switch" switch={native?"":undefined} checked={checked}
      disabled={disabled} onChange={e=>{if(!feedbackSetting)feel("tap");onChange(e.target.checked);}}/>
    <span>{label}</span>
  </label>;
}
