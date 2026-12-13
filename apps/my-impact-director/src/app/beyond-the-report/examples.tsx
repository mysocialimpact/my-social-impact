"use client";
import { kpis } from "./indicators";
import { useState } from "react";
import { Knowledge, sources } from "./knowledge";
import { Methods, methods } from "./methods";
import { People, challenges } from "./people";
import { Remit, roles } from "./remit";
import { Purpose, aims } from "./purpose";
import { Dashboard, type Choice } from "./dashboard";
import { Closing } from "./closing";

export function Demo() {
  const [revision, restart] = useState(0);
  const [stage, setStage] = useState(0);
  const [inputs, setInputs] = useState([true, true, false, false]);
  const [role, setRole] = useState(1);
  const [method, setMethod] = useState(0);
  const [voice, setVoice] = useState(0);
  const [focus, setFocus] = useState(0);
  const [actions, setActions] = useState<Choice[]>([]);
  const [expert, support] = useState(true);
  function toggle(i: number) {
    setInputs((old) =>
      old.map((v, j) => (i < 0 ? !old.every(Boolean) : i === j ? !v : v)),
    );
  }
  function reset() {
    restart((n) => n + 1);
    setStage(0);
    setInputs([true, true, false, false]);
    setRole(1);
    setMethod(0);
    setVoice(0);
    setFocus(0);
    setActions([]);
    support(true);
  }
  const brief = [
    ["Purpose", aims[stage]],
    ["Priority", kpis[focus].name],
    ["Your people", roles[role].human],
    ["AI responsibilities", roles[role].work],
    [
      "Agreed inputs",
      sources
        .filter((v, i) => inputs[i])
        .map((v) => v.name)
        .join(", ") || "To be agreed",
    ],
    [
      "Specialist method",
      methods[method].name + " · " + methods[method].question,
    ],
    [
      "Human support",
      expert
        ? "Include a professional review with " + (voice ? "Chris" : "Marcus")
        : "Team-led review",
    ],
    ["For the meeting", inputs[2] ? kpis[focus].prompt : aims[stage]],
    ["Human challenge", challenges[voice]],
    ...actions.map((v) => [
      v.owner + (v.done ? " · reviewed" : " · next meeting"),
      v.action,
    ]),
  ];
  return (
    <>
      <Purpose stage={stage} choose={setStage} />
      <Remit
        role={role}
        choose={setRole}
        expert={expert}
        support={() => support(!expert)}
      />
      <Knowledge
        key={revision}
        inputs={inputs}
        toggle={toggle}
        aim={aims[stage]}
        role={role}
        focus={focus}
        setFocus={setFocus}
      />
      <Dashboard
        {...{
          inputs,
          toggle,
          focus,
          setFocus,
          stage,
          role,
          expert,
          method,
          voice,
          actions,
          setActions,
          reset,
        }}
      />
      <div id="expertise">
        <Methods method={method} onMethod={setMethod} />
        <People voice={voice} onVoice={setVoice} />
      </div>
      <Closing key={"brief" + revision} brief={brief} />
    </>
  );
}
