import { mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { reactive } from 'vue';
import Collections from './collections.vue';
import type { Collection } from '@/types/collections';

const collectionsStore = reactive({
	collections: [] as Collection[],
	allCollections: [] as Collection[],
	sortedCollections: [] as Collection[],
	databaseCollections: [] as Collection[],
	systemCollections: [] as Collection[],
});

vi.mock('@/stores/collections', () => ({
	useCollectionsStore: () => collectionsStore,
}));

vi.mock('@/api', () => ({
	default: {
		patch: vi.fn(),
		get: vi.fn(),
	},
}));

vi.mock('file-saver', () => ({
	saveAs: vi.fn(),
}));

function collection(collection: string): Collection {
	return {
		collection,
		name: collection,
		icon: 'box',
		color: null,
		type: 'table',
		meta: {
			collection,
			icon: 'box',
			note: null,
			color: null,
			display_template: null,
			hidden: false,
			singleton: false,
			translations: null,
			archive_field: null,
			archive_value: null,
			unarchive_value: null,
			sort_field: null,
			accountability: 'all',
			sort: null,
			group: null,
			collapse: 'open',
			item_duplication_fields: null,
			versioning: false,
		},
		schema: {
			name: collection,
			comment: null,
		},
		fields: [],
	} as Collection;
}

function mountComponent() {
	return mount(Collections, {
		global: {
			mocks: {
				$t: (key: string) => key,
			},
			stubs: {
				PrivateView: {
					template: `
						<div>
							<slot name="actions" />
							<slot />
						</div>
					`,
				},
				SearchInput: {
					props: ['modelValue'],
					emits: ['update:modelValue'],
					template: `<input class="search" :value="modelValue" @input="$emit('update:modelValue', $event.target.value)" />`,
				},
				Draggable: {
					props: ['modelValue'],
					template: `
						<div>
							<slot v-for="element in modelValue" name="item" :element="element" />
						</div>
					`,
				},
				CollectionItem: {
					props: ['collection', 'visibilityTree'],
					template: `<div class="collection-item" :data-visible="visibilityTree.visible">{{ collection.collection }}</div>`,
				},
				RouterView: true,
				RouterLink: true,
				SettingsNavigation: true,
				TransitionExpand: { template: '<div><slot /></div>' },
				VBreadcrumb: true,
				VButton: true,
				VDetail: { template: '<div><slot /></div>' },
				VIcon: true,
				VInfo: true,
				VList: { template: '<div><slot /></div>' },
				VListItem: { template: '<div><slot /></div>' },
				VListItemIcon: { template: '<span><slot /></span>' },
				PrivateViewHeaderBarActionButton: true,
				SidebarDetail: true,
				CollectionDialog: true,
				CollectionOptions: true,
			},
			directives: {
				tooltip: vi.fn(),
				md: vi.fn(),
			},
		},
	});
}

describe('data model collections', () => {
	test('matches collections when the search query has surrounding whitespace', async () => {
		const posts = collection('post');
		const comments = collection('comments');

		collectionsStore.collections = [posts, comments];
		collectionsStore.allCollections = [posts, comments];
		collectionsStore.sortedCollections = [posts, comments];
		collectionsStore.databaseCollections = [posts, comments];
		collectionsStore.systemCollections = [];

		const wrapper = mountComponent();

		await wrapper.find('input.search').setValue(' post ');

		const visibleCollections = wrapper
			.findAll('.collection-item')
			.filter((item) => item.attributes('data-visible') === 'true')
			.map((item) => item.text());

		expect(visibleCollections).toEqual(['post']);
	});
});
