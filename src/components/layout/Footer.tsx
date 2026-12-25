export default function Footer({name}: { name:string }) {
  return (
    <footer className="reading end">
      <span>© {new Date().getFullYear()} {name}</span>
    </footer>
  );
}
