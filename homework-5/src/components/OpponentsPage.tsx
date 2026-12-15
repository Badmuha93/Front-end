import { Link } from "react-router";
import { Catalog } from "./Catalog";

export default function OpponentsPage() {
  return (
    <Catalog title="Соперники" defaultType="fire">
      {(options, type) =>
        options.length > 0 && (
          <ul className="opponents-list">
            {options.map((item) => (
              <li key={item.id}>
                <Link to={`/opponents/${item.id}`} state={{ type }}>
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        )
      }
    </Catalog>
  );
}
