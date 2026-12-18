import { getSorter, SortOrder, SortType } from './sorters';

describe('getSorter', () => {
  it('sorts primitive values and object fields in either direction', () => {
    const ascending = getSorter({ sortType: SortType.Priority });
    const descending = getSorter({
      sortOrder: SortOrder.Descending,
      sortType: SortType.Priority,
    });

    expect([3, 1, 2].sort(ascending)).toEqual([1, 2, 3]);
    expect(
      [{ priority: 3 }, { priority: 1 }, { priority: 2 }].sort(ascending),
    ).toEqual([{ priority: 1 }, { priority: 2 }, { priority: 3 }]);
    expect([1, 3, 2].sort(descending)).toEqual([3, 2, 1]);
  });

  it('compares strings without case by default and can preserve case', () => {
    const insensitive = getSorter({ sortType: SortType.Title });
    const sensitive = getSorter({
      isCaseSensitive: true,
      sortType: SortType.Title,
    });

    expect(['beta', 'Alpha'].sort(insensitive)).toEqual(['Alpha', 'beta']);
    expect(['beta', 'Alpha'].sort(sensitive)).toEqual(['Alpha', 'beta']);
    expect(insensitive('same', 'same')).toBe(0);
  });

  it('places missing and falsy values consistently', () => {
    const ascending = getSorter({ sortType: SortType.DueDate });
    const descending = getSorter({
      sortOrder: SortOrder.Descending,
      sortType: SortType.DueDate,
    });

    expect(ascending(5, 0)).toBe(-1);
    expect(ascending(0, 5)).toBe(1);
    expect(descending(5, 0)).toBe(1);
    expect(descending(0, 5)).toBe(-1);
    expect(ascending(undefined, undefined)).toBe(0);
  });
});
