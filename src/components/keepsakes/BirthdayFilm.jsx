import C from "../../data/keepsakeContent";
import {cloudEnabled} from "../../utils/filmCloud";
import Modal from "../Modal";
import FileActions,{useBlobURL} from "./FileActions";
const t=C.film;

export function RecordingBadge({film,inline=false}){
  return <aside className={`recording-badge${inline?" inline-recording":""}`} aria-label={t.recording}>
    <span>{inline?"REC":t.recording}</span>
    <button aria-label={t.stop} onClick={()=>film.stop()}>{t.stopShort}</button>
    <button aria-label={t.discard} onClick={()=>film.stop("discard")}>{t.discardShort}</button>
  </aside>;
}

export function FilmReview({film,view,onClose}){
  const url=useBlobURL(view.blob);
  const busy=!!view.cloudAction||!["idle","ready"].includes(view.status);
  const value=view.cloudAction==="upload"?t.uploading:busy?t.preparing:t[view.error]||t[view.cloudMessage];
  return <Modal page title={t.watch} eyebrow={C.meta.date} onClose={onClose}>
    <div className="souvenir-body film-letter">
      {view.blob&&url?<><video controls playsInline preload="metadata" src={url} aria-label={t.watch}/>
        <FileActions blob={view.blob} url={url} name={view.name==="birthday"?`birthday.${view.blob.type==="video/mp4"?"mp4":"webm"}`:view.name} label={t.download}/>
        <button className="text-button" disabled={busy} onClick={()=>film.removeLocal()}>{t.delete}</button></>:!busy&&<p>{t.empty}</p>}
      {cloudEnabled&&<div className="souvenir-actions">
        {view.blob&&view.name!==view.cloud&&<button className="subtle-button" disabled={busy} onClick={()=>film.syncCloud("upload")}>{t.upload}</button>}
        {!view.blob&&view.cloud&&<button className="subtle-button" disabled={busy} onClick={()=>film.syncCloud("restore")}>{t.restore}</button>}
        {view.cloud&&<button className="text-button" disabled={busy} onClick={()=>film.syncCloud("remove")}>{t.remove}</button>}
      </div>}
      <p role="status">{value}{view.temporary&&` ${t.temporary}`}</p>
    </div>
  </Modal>;
}
