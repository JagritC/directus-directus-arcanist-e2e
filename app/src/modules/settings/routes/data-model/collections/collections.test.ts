import { createTestingPinia } from '@pinia/testing';
import { mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { defineComponent, type PropType } from 'vue';
import Collections, { type CollectionTree } from './collections.vue';
import { useCollectionsStore } from '@/stores/collections';
import type { Collection } from '@/types/collections';

const DraggableStub = defineComponent({
	props: {
		modelValue: {
			type: Array as PropType<Collection[]>,
			required: true,
		},
	},
	template: `
		<div>
			<template v-for="item in modelValue" :key="item.collection">
				<slot name="item" :element="item" />
			</template>
		</div>
	`,
});

const PrivateViewStub = defineComponent({
	template: `
		<div>
			<slot name="actions" />
			<slot />
		</div>
	`,
});

const SearchInputStub = defineComponent({
	props: {
		modelValue: {
			type: String,
			default: null,
		},
	},
	emits: ['update:modelValue'],
	methods: {
		onInput(event: Event) {
			this.$emit('update:modelValue', (event.target as HTMLInputElement).value);
		},
	},
	template: `
		<input
			class="search-input"
			:value="modelValue"
			@input="onInput"
		>
	`,
});

const CollectionItemStub = defineComponent({
	props: {
		collection: {
			type: Object as PropType<Collection>,
			required: true,
		},
		visibilityTree: {
			type: Object as PropType<CollectionTree>,
			required: true,
		},
	},
	template: `
		<div v-if="visibilityTree.visible" class="collection-item">
			<span class="collection-name">{{ collection.collection }}</span>
			<span class="collection-search">{{ visibilityTree.search }}</span>
		</div>
	`,
});

function mountCollections(collections: Collection[]) {
	const pinia = createTestingPinia({
		createSpy: vi.fn,
		stubActions: false,
	});

	const wrapper = mount(Collections, {
		global: {
			plugins: [pinia],
			directives: {
				md: vi.fn(),
				tooltip: vi.fn(),
			},
			mocks: {
				$t: (key: string) => key,
			},
			stubs: {
				CollectionDialog: true,
				CollectionItem: CollectionItemStub,
				CollectionOptions: true,
				Draggable: DraggableStub,
				PrivateView: PrivateViewStub,
				PrivateViewHeaderBarActionButton: true,
				RouterLink: true,
				RouterView: true,
				SearchInput: SearchInputStub,
				SettingsNavigation: true,
				SidebarDetail: true,
				TransitionExpand: true,
				VBreadcrumb: true,
				VButton: true,
				VDetail: PrivateViewStub,
				VIcon: true,
				VInfo: true,
				VList: PrivateViewStub,
				VListItem: PrivateViewStub,
				VListItemIcon: PrivateViewStub,
			},
		},
	});

	const collectionsStore = useCollectionsStore();
	collectionsStore.collections = collections.map(collectionsStore.prepareCollectionForApp);

	return wrapper;
}

describe('data model collections', () => {
	test('trims leading and trailing whitespace before filtering collections', async () => {
		const wrapper = mountCollections([
			{
				collection: 'post',
				meta: {},
				schema: {},
				type: 'table',
			} as Collection,
			{
				collection: 'pages',
				meta: {},
				schema: {},
				type: 'table',
			} as Collection,
		]);

		await wrapper.find('input.search-input').setValue(' post ');

		const visibleCollections = wrapper.findAll('.collection-name').map((collection) => collection.text());

		expect(visibleCollections).toEqual(['post']);
		expect(wrapper.find('.collection-search').text()).toBe('post');
	});
});
