import React from 'react';
import {useWorkspace} from '../workspace/WorkspaceContext.jsx';
import SceneArt from './SceneArt.jsx';

export function Emblem({value}){return <svg width="26" height="28" viewBox="0 0 120 126" className="ds-gem" aria-hidden="true">
<path fill="currentColor" fillOpacity=".08" d="M60 3L114 34L112 93L60 123L8 93L6 34Z"/>
<g stroke="currentColor" strokeLinejoin="round" strokeWidth={value?1.5:4} fill="none">
<path d="M60 3L114 34L112 93L60 123L8 93L6 34ZM60 3L26 39L6 34L18 91L8 93M60 3L94 39L114 34L102 91L112 93M26 39L94 39L60 107ZM60 107L60 123M26 39L18 91L60 107L102 91L94 39"/>
<path fill="currentColor" fillOpacity=".23" d="M60 3L94 39H26ZM18 91L26 39L60 107ZM60 107L94 39L102 91Z"/></g>
{value&&<text x="60" y="67" textAnchor="middle" fill="currentColor" fontWeight="700" fontSize={String(value).length>3?13:String(value).length>2?19:26}>{value}</text>}</svg>}

export function Panorama({children,variant=0}) {
  const {workspace}=useWorkspace();
  return <section className="ds-banner">
    {workspace.preferences.interfaceStyle==='fantasy' && <SceneArt mode={workspace.preferences.isDarkTheme?variant:2}/>}
    <div className="ds-banner-text">{children}</div>
  </section>;
}
