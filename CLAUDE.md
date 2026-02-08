# Claude Code 개발 가이드

## UI 컴포넌트 규칙

### Select (드롭다운)

**Native `<select>` 사용 금지** - iOS Safari에서 position 및 zoom 이슈 발생

항상 커스텀 컴포넌트 `UiSelectDropdown` 사용:

```vue
<UiSelectDropdown
  v-model="selectedValue"
  :options="options"
  placeholder="선택하세요"
  min-width="120px"
/>
```

옵션 배열 형식:
```ts
const options = [
  { value: '', label: '전체' },
  { value: 'option1', label: '옵션 1' },
  { value: 'option2', label: '옵션 2' },
];
```

컴포넌트 위치: `app/components/ui/SelectDropdown.vue`
