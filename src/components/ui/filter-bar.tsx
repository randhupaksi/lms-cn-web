import type { ReactNode } from "react";
import { Search, SlidersHorizontal } from "lucide-react";

type FilterControls =
  | readonly [ReactNode, ReactNode]
  | readonly [ReactNode, ReactNode, ReactNode]
  | readonly [ReactNode, ReactNode, ReactNode, ReactNode];

type FilterBarProps =
  | {
      search: ReactNode;
      filters: FilterControls;
      actions?: ReactNode;
      description?: string;
      children?: never;
    }
  | {
      children: ReactNode;
      description?: string;
      search?: never;
      filters?: never;
    };

export function FilterSearch({
  label,
  placeholder,
  value,
  onValueChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <label className="field-label filter-search">
      {label}
      <span className="filter-search-control">
        <Search size={18} aria-hidden="true" />
        <input
          className="filter-search-input"
          type="search"
          value={value}
          onChange={(event) => onValueChange(event.currentTarget.value)}
          placeholder={placeholder}
        />
      </span>
    </label>
  );
}

type FilterWorkspaceProps = Extract<
  FilterBarProps,
  { search: ReactNode; filters: FilterControls }
>;

function isFilterWorkspace(
  props: FilterBarProps,
): props is FilterWorkspaceProps {
  return "search" in props && props.search !== undefined;
}

export function FilterBar(props: FilterBarProps) {
  return (
    <div className="filter-bar">
      <div className="filter-bar-label">
        <SlidersHorizontal aria-hidden="true" size={16} />
        <span>{props.description ?? "Cari & filter"}</span>
      </div>
      {isFilterWorkspace(props) ? (
        <div className="filter-workspace-controls">
          <div className="filter-workspace-search">{props.search}</div>
          <div className="filter-workspace-filters">
            {props.filters.map((filter, index) => (
              <div className="filter-workspace-filter" key={index}>
                {filter}
              </div>
            ))}
          </div>
          {props.actions ? <div className="filter-workspace-actions">{props.actions}</div> : null}
        </div>
      ) : (
        <div className="filter-bar-fields">{props.children}</div>
      )}
    </div>
  );
}
