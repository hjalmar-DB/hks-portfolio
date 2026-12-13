function WOBOFlipCard({site:e,copy:t,shot:n,soon:r}){
  let m=e.id===`jarnverk`?{src:`/assets/hero-Jarn29.webp`,width:1400,height:875}:vi(e.id).shots.find(e=>e.device===`mobile`);
  let[i,a]=(0,u.useState)(!1),[o,s]=(0,u.useState)(!1),c=(0,u.useRef)(null),l=(0,u.useRef)(null),d=(0,u.useRef)(!1),f="project-card-back-"+e.id;
  (0,u.useEffect)(()=>{if(!d.current){d.current=!0;return}if(i)l.current&&l.current.focus();else c.current&&c.current.focus()},[i]);
  let p=e=>{s(!0),a(e),setTimeout(()=>s(!1),650)};
  return (0,A.jsx)("li",{className:"project-card"+(i?" is-flipped":"")+(o?" is-flipping":""),children:
    (0,A.jsx)("div",{className:"project-card-scene",children:
      (0,A.jsxs)("div",{className:"project-card-inner",children:[
        (0,A.jsx)("div",{className:"project-card-face project-card-front",inert:i||void 0,children:
          (0,A.jsxs)("button",{type:"button",className:"project-card-toggle",ref:c,"aria-expanded":i,"aria-controls":f,onClick:()=>p(!0),children:[
(0,A.jsxs)("span",{className:"project-card-media",children:[
              (0,A.jsxs)("span",{className:"project-card-chrome","aria-hidden":"true",children:[
                (0,A.jsxs)("span",{className:"project-card-dots",children:[(0,A.jsx)("i",{}),(0,A.jsx)("i",{}),(0,A.jsx)("i",{})]}),
                (0,A.jsx)("span",{className:"project-card-url",children:e.domain})
              ]}),
              (0,A.jsx)("span",{className:"project-card-shot",children:n?(0,A.jsxs)("picture",{children:[m?(0,A.jsx)("source",{media:"(max-width: 699px)",srcSet:m.src,width:m.width,height:m.height}):null,(0,A.jsx)("img",{src:n.src,width:n.width,height:n.height,alt:t&&t.alt||("Skjámynd af "+(e.id==="draumabilar"?"vef Draumabíla":e.id==="kjarnaverk"?"vef Kjarnaverks":e.id==="thruman"?"vefverslun Þrumunnar":e.id==="jarnverk"?"vef Járnverks":e.name)+". "+(t&&t.summary||"Verkefni hjá Wobo.")),loading:"lazy",decoding:"async"})]}):(0,A.jsx)("span",{className:"work-empty",children:e.name})})
            ]}),
            (0,A.jsxs)("span",{className:"project-card-caption",children:[
              (0,A.jsx)("span",{className:"project-card-name",children:e.name}),
              t&&t.summary?(0,A.jsx)("span",{className:"project-card-desc",children:t.summary}):null,
              (0,A.jsx)("span",{className:"project-card-hint","aria-hidden":"true",children:"Smelltu til að sjá meira"})
            ]})
          ]})
        }),
        (0,A.jsxs)("div",{className:"project-card-face project-card-back",id:f,inert:i?void 0:!0,onClick:e=>{if(!e.target.closest("a,button"))p(!1)},children:[
          (0,A.jsxs)("div",{className:"project-card-back-body",children:[
            (0,A.jsx)("h3",{children:e.name}),
            t&&t.category&&(0,A.jsx)("p",{className:"meta",children:t.category}),
            r&&(0,A.jsx)("p",{className:"status-pill",children:"Í vinnslu"}),
            t&&t.summary&&(0,A.jsx)("p",{children:t.summary}),
            (0,A.jsxs)("dl",{className:"project-card-specs",children:[
              e.stack&&e.stack.length>0&&(0,A.jsxs)(A.Fragment,{children:[
                (0,A.jsx)("dt",{className:"meta",children:"Tækni"}),
                (0,A.jsx)("dd",{className:"project-card-tech",children:e.stack.map(t=>fr[t]||t).join(" · ")})
              ]}),
              e.colors&&e.colors.length>0&&(0,A.jsxs)(A.Fragment,{children:[
                (0,A.jsx)("dt",{className:"meta",children:"Litir"}),
                (0,A.jsx)("dd",{children:(0,A.jsx)("ul",{className:"project-card-swatches",children:e.colors.map(t=>(0,A.jsxs)("li",{children:[
                  (0,A.jsx)("span",{className:"swatch",style:{background:t},"aria-hidden":"true"}),
                  (0,A.jsx)("span",{className:"meta",children:t})
                ]},t))})})
              ]}),
              e.fonts&&e.fonts.length>0&&(0,A.jsxs)(A.Fragment,{children:[
                (0,A.jsx)("dt",{className:"meta",children:"Letur"}),
                (0,A.jsx)("dd",{children:e.fonts.join(", ")})
              ]})
            ]})
          ]}),
          (0,A.jsxs)("div",{className:"project-card-back-actions",children:[
            (0,A.jsx)(Dn,{className:"button solid",to:"/verkefni/"+e.id+"/",children:"Skoða verkefni"}),
            (0,A.jsx)("button",{type:"button",className:"project-card-unflip",ref:l,"aria-label":"Fletta spjaldi aftur",onClick:e=>{e.stopPropagation(),p(!1)},children:"↺"})
          ]})
        ]})
      ]})
    })
  });
}
