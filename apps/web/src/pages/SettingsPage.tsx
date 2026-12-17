// Owner: auth & roles workstream.
export function SettingsPage() {
  // TODO: workspace members, roles, invites
  const members = [
  { name: "Carolyn", role: "ADMIN" },
  { name: "Jacob", role: "ADMIN" },
  {name: "Frank", role: "VIEWER" }, 
];
  return <main><h1>Settings</h1><ul> {members.map((member) => (
          <li key={member.name}>
  {member.name}{" "}
  <select defaultValue={member.role}>
    <option>ADMIN</option>
    <option>MEMBER</option>
    <option>VIEWER</option>
  </select>
</li>
        ))}</ul></main>;
}