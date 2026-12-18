import type { ComponentProps, ReactNode } from 'react';
import { useContext, useEffect, useRef, useState } from 'react';
import { Keyboard, TouchableOpacity } from 'react-native';
import type { TextInputFocusEvent } from 'react-native';

import { ThemeAwareButton } from './ThemeAwareButton';
import { ThemeAwareCollapsible } from './ThemeAwareCollapsible';
import { ThemeAwareDropdown } from './ThemeAwareDropdown';
import type { ThemeAwareDropdownOption } from './ThemeAwareDropdown';
import { ThemeAwareInput } from './ThemeAwareInput';
import type { ThemeAwareInputProps } from './ThemeAwareInput';
import { ThemeAwareText } from './ThemeAwareText';
import { ThemeAwareTextColorContext } from './ThemeAwareTextColorContext';
import type { ThemeAwareTimePickerProps } from './ThemeAwareTimePicker';
import { ThemeAwareTimePicker } from './ThemeAwareTimePicker';
import { ThemedModal } from './ThemedModal';
import { HStack } from './hstack';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  FilterIcon,
  Icon,
  SearchIcon,
} from './icon';
import { useThemeAwareColors } from './useThemeAwareColors';
import { useThemeAwareI18n } from './useThemeAwareI18n';
import { VStack } from './vstack';

export type ThemeAwareSearchInputConfig = Omit<
  ThemeAwareInputProps,
  'defaultValue' | 'onChangeText' | 'value'
> & {
  label: string;
  placeholder?: string;
};

export type ThemeAwareSearchFilterValue = string | Date | null;

type ThemeAwareSearchStringKey<FilterValuesT extends object> = {
  [Key in keyof FilterValuesT]-?: FilterValuesT[Key] extends string
    ? Key
    : never;
}[keyof FilterValuesT] &
  string;

type ThemeAwareSearchTextKey<FilterValuesT extends object> = {
  [Key in keyof FilterValuesT]-?: FilterValuesT[Key] extends string
    ? string extends FilterValuesT[Key]
      ? Key
      : never
    : never;
}[keyof FilterValuesT] &
  string;

type ThemeAwareSearchDateKey<FilterValuesT extends object> = {
  [Key in keyof FilterValuesT]-?: FilterValuesT[Key] extends Date | null
    ? Key
    : never;
}[keyof FilterValuesT] &
  string;

export type ThemeAwareSearchDropdownField<FilterValuesT extends object> = {
  [Key in ThemeAwareSearchStringKey<FilterValuesT>]: {
    filterKey: Key;
    label: string;
    options: readonly (ThemeAwareDropdownOption & {
      value: Extract<FilterValuesT[Key], string>;
    })[];
    placeholder: string;
    type: 'dropdown';
  };
}[ThemeAwareSearchStringKey<FilterValuesT>];

export type ThemeAwareSearchTextField<FilterValuesT extends object> = {
  [Key in ThemeAwareSearchTextKey<FilterValuesT>]: Omit<
    ThemeAwareSearchInputConfig,
    'label'
  > & {
    filterKey: Key;
    label: string;
    type: 'input';
  };
}[ThemeAwareSearchTextKey<FilterValuesT>];

export type ThemeAwareSearchDateFieldConfig = Omit<
  ThemeAwareTimePickerProps,
  'onChange' | 'onClear' | 'value'
> & {
  label: string;
};

export type ThemeAwareSearchDateField<FilterValuesT extends object> = {
  [Key in ThemeAwareSearchDateKey<FilterValuesT>]: ThemeAwareSearchDateFieldConfig & {
    filterKey: Key;
    type: 'date';
  };
}[ThemeAwareSearchDateKey<FilterValuesT>];

export type ThemeAwareSearchField<FilterValuesT extends object> =
  | ThemeAwareSearchTextField<FilterValuesT>
  | ThemeAwareSearchDropdownField<FilterValuesT>
  | ThemeAwareSearchDateField<FilterValuesT>;

export type ThemeAwareSearchFilterState<FilterValuesT extends object> = {
  filters: FilterValuesT;
  search: string;
};

export type ThemeAwareSearchFilterRow<FilterValuesT extends object> = {
  fields: readonly ThemeAwareSearchField<FilterValuesT>[];
  id: string;
  keyboardGroup?: string;
};

export type ThemeAwareSearchMessageRow<FilterValuesT extends object> = {
  id: string;
  keyboardGroup?: string;
  message: string;
  showWhen?: (state: ThemeAwareSearchFilterState<FilterValuesT>) => boolean;
  textProps?: Omit<ComponentProps<typeof ThemeAwareText>, 'children'>;
};

export type ThemeAwareSearchRow<FilterValuesT extends object> =
  | ThemeAwareSearchFilterRow<FilterValuesT>
  | ThemeAwareSearchMessageRow<FilterValuesT>;

export type ThemeAwareSearchSortOrder = 'ascending' | 'descending';

type ThemeAwareSearchModal = 'search' | 'filters' | 'sort';

export type ThemeAwareSearchSortValue =
  | string
  | number
  | Date
  | null
  | undefined;

export type ThemeAwareSearchSortOption<ItemT> = ThemeAwareDropdownOption & {
  compareValues?: (
    left: ThemeAwareSearchSortValue,
    right: ThemeAwareSearchSortValue,
  ) => number;
  getValue: (item: ItemT) => ThemeAwareSearchSortValue;
};

export type ThemeAwareSearchSortConfig<ItemT = unknown> = {
  field: {
    initialValue: string;
    label: string;
    options: readonly ThemeAwareSearchSortOption<ItemT>[];
    placeholder: string;
  };
  keyboardGroup?: string;
  order: {
    initialValue: ThemeAwareSearchSortOrder;
    label: string;
    options: readonly (ThemeAwareDropdownOption & {
      value: ThemeAwareSearchSortOrder;
    })[];
    placeholder: string;
  };
  tieBreaker?: (
    left: ItemT,
    right: ItemT,
    order?: ThemeAwareSearchSortOrder,
  ) => number;
};

export type ThemeAwareSearchClearFiltersConfig = {
  label: string;
  variant?: ComponentProps<typeof ThemeAwareButton>['variant'];
};

export type ThemeAwareSearchLoadMoreConfig = {
  fetchNextPage: () => void | Promise<unknown>;
  hasNextPage: boolean;
  isFetchNextPageError: boolean;
  isFetchingNextPage: boolean;
};

export type ThemeAwareSearchRenderState<ItemT> = {
  hasActiveFilters: boolean;
  isFilterStateValid: boolean;
  items: ItemT[];
  searchControls: ReactNode;
};

export type ThemeAwareSearchProps<ItemT, FilterValuesT extends object> = {
  children: (state: ThemeAwareSearchRenderState<ItemT>) => ReactNode;
  clearFilters?: ThemeAwareSearchClearFiltersConfig;
  compactOnKeyboard?: boolean;
  controlsPresentation?: 'collapsible' | 'modal';
  controlIconColor?: string;
  filterItems: (
    items: readonly ItemT[],
    state: ThemeAwareSearchFilterState<FilterValuesT>,
  ) => readonly ItemT[];
  filterRows?: readonly ThemeAwareSearchRow<FilterValuesT>[];
  initialFilters: FilterValuesT;
  isFilterStateValid?: (
    state: ThemeAwareSearchFilterState<FilterValuesT>,
  ) => boolean;
  items: readonly ItemT[];
  loadMoreWhileFiltered?: ThemeAwareSearchLoadMoreConfig;
  onFilterStateChange?: (
    state: ThemeAwareSearchFilterState<FilterValuesT>,
  ) => void;
  search: ThemeAwareSearchInputConfig & { placeholder: string };
  sort?: ThemeAwareSearchSortConfig<ItemT>;
  space?: ComponentProps<typeof VStack>['space'];
};

type RenderedSearchField =
  | (ThemeAwareSearchInputConfig & {
      onChangeText: (value: string) => void;
      type: 'input';
      value: string;
    })
  | {
      label: string;
      onValueChange: (value: string) => void;
      options: readonly ThemeAwareDropdownOption[];
      placeholder: string;
      selectedValue: string;
      type: 'dropdown';
    }
  | (ThemeAwareSearchDateFieldConfig & {
      onChange: NonNullable<ThemeAwareTimePickerProps['onChange']>;
      onClear?: () => void;
      type: 'date';
      value: Date | null;
    });

function compareSortValues(
  left: ThemeAwareSearchSortValue,
  right: ThemeAwareSearchSortValue,
) {
  if (left == null || right == null) {
    if (left == null && right == null) return 0;
    return left == null ? 1 : -1;
  }

  if (left instanceof Date && right instanceof Date) {
    const leftTime = left.getTime();
    const rightTime = right.getTime();
    if (!Number.isFinite(leftTime) || !Number.isFinite(rightTime)) {
      throw new RangeError('ThemeAwareSearch sort values must be valid dates.');
    }

    return leftTime < rightTime ? -1 : leftTime > rightTime ? 1 : 0;
  }

  if (typeof left === 'number' && typeof right === 'number') {
    if (!Number.isFinite(left) || !Number.isFinite(right)) {
      throw new RangeError('ThemeAwareSearch sort values must be finite.');
    }

    return left < right ? -1 : left > right ? 1 : 0;
  }

  if (typeof left === 'string' && typeof right === 'string') {
    return left.toLocaleLowerCase().localeCompare(right.toLocaleLowerCase());
  }

  throw new TypeError(
    'ThemeAwareSearch sort values must use a consistent supported type.',
  );
}

export function getAlphabeticalSortValue(values: readonly string[]): string {
  return [...values].sort(compareSortValues).join(', ');
}

export function sortThemeAwareSearchItems<ItemT>(
  items: readonly ItemT[],
  sort: ThemeAwareSearchSortConfig<ItemT>,
  selectedField = sort.field.initialValue,
  selectedOrder = sort.order.initialValue,
): ItemT[] {
  const sortOption = sort.field.options.find(
    ({ value }) => value === selectedField,
  );
  if (!sortOption) {
    throw new Error(
      `ThemeAwareSearch has no sort option for "${selectedField}".`,
    );
  }

  if (!sort.order.options.some(({ value }) => value === selectedOrder)) {
    throw new Error(
      `ThemeAwareSearch has no sort order for "${selectedOrder}".`,
    );
  }

  const direction = selectedOrder === 'ascending' ? 1 : -1;

  return items
    .map((item, index) => ({
      item,
      index,
      value: sortOption.getValue(item),
    }))
    .sort((left, right) => {
      const comparison =
        sortOption.compareValues?.(left.value, right.value) ??
        compareSortValues(left.value, right.value);
      if (!Number.isFinite(comparison)) {
        throw new RangeError(
          'ThemeAwareSearch sort comparators must return finite numbers.',
        );
      }
      if (comparison !== 0) return comparison * direction;

      const tieComparison = sort.tieBreaker?.(
        left.item,
        right.item,
        selectedOrder,
      );
      if (tieComparison !== undefined) {
        if (!Number.isFinite(tieComparison)) {
          throw new RangeError(
            'ThemeAwareSearch sort tie-breakers must return finite numbers.',
          );
        }
        if (tieComparison !== 0) return tieComparison;
      }

      return left.index - right.index;
    })
    .map(({ item }) => item);
}

function FormField({
  children,
  label,
}: {
  children: ComponentProps<typeof VStack>['children'];
  label: string;
}) {
  return (
    <VStack space="xs">
      <ThemeAwareText fontWeight="$semibold">{label}</ThemeAwareText>
      {children}
    </VStack>
  );
}

function SearchField({
  field,
  keyboardGroup,
  onKeyboardGroupFocus,
}: {
  field: RenderedSearchField;
  keyboardGroup?: string;
  onKeyboardGroupFocus: (group?: string) => void;
}) {
  if (field.type === 'input') {
    const {
      inputFieldProps,
      label,
      onChangeText,
      placeholder,
      type: _type,
      value,
      ...inputProps
    } = field;
    const handleFocus = (event: TextInputFocusEvent) => {
      inputFieldProps?.onFocus?.(event);
      onKeyboardGroupFocus(keyboardGroup);
    };

    return (
      <FormField label={label}>
        <ThemeAwareInput
          {...inputProps}
          onChangeText={onChangeText}
          value={value}
          inputFieldProps={{
            ...inputFieldProps,
            ...(placeholder === undefined ? {} : { placeholder }),
            onFocus: handleFocus,
          }}
        />
      </FormField>
    );
  }

  if (field.type === 'dropdown') {
    const { label, type: _type, ...dropdownProps } = field;

    return (
      <FormField label={label}>
        <ThemeAwareDropdown {...dropdownProps} />
      </FormField>
    );
  }

  const { accessibilityLabel, label, type: _type, ...datePickerProps } = field;

  return (
    <FormField label={label}>
      <ThemeAwareTimePicker
        {...datePickerProps}
        accessibilityLabel={accessibilityLabel ?? label}
      />
    </FormField>
  );
}

function areFilterValuesEqual(left: unknown, right: unknown) {
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }

  return Object.is(left, right);
}

function haveFiltersChanged<FilterValuesT extends object>(
  filters: FilterValuesT,
  initialFilters: FilterValuesT,
) {
  return Object.keys(initialFilters).some((key) => {
    const filterKey = key as keyof FilterValuesT;
    return !areFilterValuesEqual(filters[filterKey], initialFilters[filterKey]);
  });
}

export function ThemeAwareSearch<ItemT, FilterValuesT extends object>({
  children,
  clearFilters,
  compactOnKeyboard = false,
  controlsPresentation = 'collapsible',
  controlIconColor,
  filterItems,
  filterRows = [],
  initialFilters,
  isFilterStateValid,
  items,
  loadMoreWhileFiltered,
  onFilterStateChange,
  search,
  sort,
  space = 'md',
}: ThemeAwareSearchProps<ItemT, FilterValuesT>) {
  const [isSearchOptionsCollapsed, setIsSearchOptionsCollapsed] =
    useState(true);
  const [activeSearchModal, setActiveSearchModal] =
    useState<ThemeAwareSearchModal | null>(null);
  const [activeKeyboardGroup, setActiveKeyboardGroup] = useState<string | null>(
    null,
  );
  const [searchValue, setSearchValue] = useState('');
  const [filterValues, setFilterValues] = useState(initialFilters);
  const [sortField, setSortField] = useState(sort?.field.initialValue ?? '');
  const [sortOrder, setSortOrder] = useState<ThemeAwareSearchSortOrder>(
    sort?.order.initialValue ?? 'ascending',
  );
  const { textColor } = useThemeAwareColors();
  const inheritedTextColor = useContext(ThemeAwareTextColorContext);
  const searchControlIconColor =
    controlIconColor ?? inheritedTextColor ?? textColor;
  const { t } = useThemeAwareI18n();
  const filterState = { search: searchValue, filters: filterValues };
  const onFilterStateChangeRef = useRef(onFilterStateChange);
  const hasActiveFilters =
    searchValue.trim().length > 0 ||
    haveFiltersChanged(filterValues, initialFilters);
  const filterStateIsValid = isFilterStateValid?.(filterState) ?? true;
  const filteredItems = filterItems(items, filterState);
  const sortedItems = sort
    ? sortThemeAwareSearchItems(filteredItems, sort, sortField, sortOrder)
    : [...filteredItems];
  const fetchNextPage = loadMoreWhileFiltered?.fetchNextPage;
  const hasNextPage = loadMoreWhileFiltered?.hasNextPage ?? false;
  const isFetchingNextPage = loadMoreWhileFiltered?.isFetchingNextPage ?? false;
  const isFetchNextPageError =
    loadMoreWhileFiltered?.isFetchNextPageError ?? false;

  useEffect(() => {
    onFilterStateChangeRef.current = onFilterStateChange;
  }, [onFilterStateChange]);

  useEffect(() => {
    onFilterStateChangeRef.current?.({
      search: searchValue,
      filters: filterValues,
    });
  }, [filterValues, searchValue]);

  useEffect(() => {
    if (!compactOnKeyboard) {
      setActiveKeyboardGroup(null);
      return;
    }

    const keyboardDidHide = Keyboard.addListener('keyboardDidHide', () => {
      setActiveKeyboardGroup(null);
    });

    return () => keyboardDidHide.remove();
  }, [compactOnKeyboard]);

  useEffect(() => {
    if (
      hasActiveFilters &&
      filterStateIsValid &&
      fetchNextPage &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    ) {
      fetchNextPage();
    }
  }, [
    fetchNextPage,
    filterStateIsValid,
    hasActiveFilters,
    hasNextPage,
    isFetchNextPageError,
    isFetchingNextPage,
  ]);

  const onKeyboardGroupFocus = (group?: string) => {
    if (compactOnKeyboard && group) {
      setActiveKeyboardGroup(group);
    }
  };
  const isVisible = (keyboardGroup?: string) =>
    !compactOnKeyboard ||
    activeKeyboardGroup === null ||
    keyboardGroup === activeKeyboardGroup;
  const updateFilterValue = <Key extends keyof FilterValuesT>(
    key: Key,
    value: FilterValuesT[Key],
  ) => {
    setFilterValues((current) => {
      const updated: FilterValuesT = { ...current };
      updated[key] = value;
      return updated;
    });
  };
  const renderFilterField = (
    field: ThemeAwareSearchField<FilterValuesT>,
  ): RenderedSearchField => {
    if (field.type === 'input') {
      const { filterKey, ...fieldProps } = field;
      const value = filterValues[filterKey];
      if (typeof value !== 'string') {
        throw new TypeError(
          `ThemeAwareSearch text filter "${filterKey}" must be a string.`,
        );
      }

      return {
        ...fieldProps,
        type: 'input',
        value,
        onChangeText: (nextValue) =>
          updateFilterValue(
            filterKey,
            nextValue as FilterValuesT[typeof filterKey],
          ),
      };
    }

    if (field.type === 'dropdown') {
      const { filterKey, ...fieldProps } = field;
      const value = filterValues[filterKey];
      if (typeof value !== 'string') {
        throw new TypeError(
          `ThemeAwareSearch dropdown filter "${filterKey}" must be a string.`,
        );
      }

      return {
        ...fieldProps,
        type: 'dropdown',
        selectedValue: value,
        onValueChange: (value) => {
          const option = field.options.find(
            ({ value: optionValue }) => optionValue === value,
          );
          if (option) {
            updateFilterValue(
              filterKey,
              option.value as FilterValuesT[typeof filterKey],
            );
          }
        },
      };
    }

    const { filterKey, ...fieldProps } = field;
    const value = filterValues[filterKey];
    let selectedDate: Date | null;
    if (value === null) {
      selectedDate = null;
    } else if (value instanceof Date) {
      selectedDate = value;
    } else {
      throw new TypeError(
        `ThemeAwareSearch date filter "${filterKey}" must be a date or null.`,
      );
    }

    return {
      ...fieldProps,
      type: 'date',
      value: selectedDate,
      onChange: (event, date) => {
        if (event.type === 'set' && date) {
          updateFilterValue(filterKey, date as FilterValuesT[typeof filterKey]);
        }
      },
      onClear: () =>
        updateFilterValue(filterKey, null as FilterValuesT[typeof filterKey]),
    };
  };
  const searchField: RenderedSearchField = {
    ...search,
    type: 'input',
    value: searchValue,
    onChangeText: setSearchValue,
  };
  const searchOptions = isVisible('search') ? (
    <SearchField
      field={searchField}
      keyboardGroup="search"
      onKeyboardGroupFocus={onKeyboardGroupFocus}
    />
  ) : null;
  const filterOptions = filterRows.map((row) => {
    if (!isVisible(row.keyboardGroup)) return null;

    if ('message' in row) {
      if (row.showWhen && !row.showWhen(filterState)) return null;

      return (
        <ThemeAwareText key={row.id} {...row.textProps}>
          {row.message}
        </ThemeAwareText>
      );
    }

    if (row.fields.length === 1) {
      return (
        <SearchField
          key={row.id}
          field={renderFilterField(row.fields[0])}
          keyboardGroup={row.keyboardGroup}
          onKeyboardGroupFocus={onKeyboardGroupFocus}
        />
      );
    }

    return (
      <HStack key={row.id} space="sm" className="items-start">
        {row.fields.map((field, index) => (
          <VStack key={`${row.id}-${index}`} className="flex-1">
            <SearchField
              field={renderFilterField(field)}
              keyboardGroup={row.keyboardGroup}
              onKeyboardGroupFocus={onKeyboardGroupFocus}
            />
          </VStack>
        ))}
      </HStack>
    );
  });
  const sortOptions =
    sort && isVisible(sort.keyboardGroup) ? (
      <HStack space="sm" className="items-start">
        <VStack className="flex-1">
          <SearchField
            field={{
              label: sort.field.label,
              options: sort.field.options,
              placeholder: sort.field.placeholder,
              selectedValue: sortField,
              type: 'dropdown',
              onValueChange: (value) => {
                if (
                  sort.field.options.some((option) => option.value === value)
                ) {
                  setSortField(value);
                }
              },
            }}
            keyboardGroup={sort.keyboardGroup}
            onKeyboardGroupFocus={onKeyboardGroupFocus}
          />
        </VStack>
        <VStack className="flex-1">
          <SearchField
            field={{
              label: sort.order.label,
              options: sort.order.options,
              placeholder: sort.order.placeholder,
              selectedValue: sortOrder,
              type: 'dropdown',
              onValueChange: (value) => {
                const option = sort.order.options.find(
                  ({ value: optionValue }) => optionValue === value,
                );
                if (option) {
                  setSortOrder(option.value);
                }
              },
            }}
            keyboardGroup={sort.keyboardGroup}
            onKeyboardGroupFocus={onKeyboardGroupFocus}
          />
        </VStack>
      </HStack>
    ) : null;
  const clearFiltersButton =
    clearFilters && hasActiveFilters && isVisible() ? (
      <ThemeAwareButton
        variant={clearFilters.variant}
        onPress={() => {
          setSearchValue('');
          setFilterValues(initialFilters);
        }}
      >
        {clearFilters.label}
      </ThemeAwareButton>
    ) : null;
  const filterAndSortOptions = (
    <VStack space={space}>
      {searchOptions}
      {filterOptions}
      {sortOptions}
      {clearFiltersButton}
    </VStack>
  );
  const openSearchModal = (modal: ThemeAwareSearchModal) => {
    setActiveKeyboardGroup(null);
    setActiveSearchModal(modal);
  };
  const closeSearchModal = () => {
    setActiveKeyboardGroup(null);
    setActiveSearchModal(null);
  };
  const searchControlsHeader = (
    <TouchableOpacity
      activeOpacity={0.75}
      accessibilityLabel={t('common.filterAndSort')}
      accessibilityRole="button"
      accessibilityState={{ expanded: !isSearchOptionsCollapsed }}
      onPress={() => setIsSearchOptionsCollapsed((collapsed) => !collapsed)}
      style={{
        justifyContent: 'center',
        minHeight: 44,
      }}
    >
      <HStack space="xs" className="items-center">
        <ThemeAwareText fontWeight="$semibold">
          {t('common.filterAndSort')}
        </ThemeAwareText>
        <Icon
          as={isSearchOptionsCollapsed ? ChevronDownIcon : ChevronUpIcon}
          color={searchControlIconColor}
          size="sm"
        />
      </HStack>
    </TouchableOpacity>
  );
  const searchControlsContent = (
    <ThemeAwareCollapsible collapsed={isSearchOptionsCollapsed}>
      {filterAndSortOptions}
    </ThemeAwareCollapsible>
  );
  const collapsibleSearchControls = (
    <VStack space={isSearchOptionsCollapsed ? undefined : space}>
      {searchControlsHeader}
      {searchControlsContent}
    </VStack>
  );
  const hasActiveSort =
    sort !== undefined &&
    (sortField !== sort.field.initialValue ||
      sortOrder !== sort.order.initialValue);
  const renderModalControl = (
    icon: typeof SearchIcon | typeof FilterIcon | typeof ChevronsUpDownIcon,
    label: string,
    modal: ThemeAwareSearchModal,
    isSelected: boolean,
  ) => (
    <TouchableOpacity
      activeOpacity={0.75}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{
        expanded: activeSearchModal === modal,
        selected: isSelected,
      }}
      onPress={() => openSearchModal(modal)}
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 44,
        minWidth: 44,
      }}
    >
      <Icon as={icon} color={searchControlIconColor} size="md" />
    </TouchableOpacity>
  );
  const activeSearchModalTitle =
    activeSearchModal === 'search'
      ? t('common.search')
      : activeSearchModal === 'filters'
        ? t('common.filters')
        : t('common.sort');
  const activeSearchModalContent =
    activeSearchModal === 'search' ? (
      <VStack space={space}>{searchOptions}</VStack>
    ) : activeSearchModal === 'filters' ? (
      <VStack space={space}>
        {filterOptions}
        {clearFiltersButton}
      </VStack>
    ) : (
      <VStack space={space}>{sortOptions}</VStack>
    );
  const modalSearchControls = (
    <>
      <HStack space="xs" className="items-center justify-end">
        {renderModalControl(
          SearchIcon,
          t('common.search'),
          'search',
          searchValue.trim().length > 0,
        )}
        {filterRows.length > 0
          ? renderModalControl(
              FilterIcon,
              t('common.filters'),
              'filters',
              haveFiltersChanged(filterValues, initialFilters),
            )
          : null}
        {sort
          ? renderModalControl(
              ChevronsUpDownIcon,
              t('common.sort'),
              'sort',
              hasActiveSort,
            )
          : null}
      </HStack>
      {activeSearchModal ? (
        <ThemedModal
          cancelButton={
            activeSearchModal === 'search' && searchValue.length > 0
              ? {
                  action: 'secondary',
                  onPress: () => setSearchValue(''),
                  text: t('common.clear'),
                }
              : undefined
          }
          confirmButton={{
            text: t('common.done'),
            onPress: closeSearchModal,
          }}
          isVisible
          onClose={closeSearchModal}
          title={activeSearchModalTitle}
        >
          {activeSearchModalContent}
        </ThemedModal>
      ) : null}
    </>
  );
  const searchControls =
    controlsPresentation === 'modal'
      ? modalSearchControls
      : collapsibleSearchControls;

  return children({
    hasActiveFilters,
    isFilterStateValid: filterStateIsValid,
    items: sortedItems,
    searchControls,
  });
}
