import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, output, viewChildren } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PermissionsService } from '@core/services/permissions.service';
import { Author } from '@data/authors';
import { Category, categorySchema, Post, PostRequest } from '@data/blog';
import { MarkdownComponent } from '@shared/components/markdown/markdown.component';

@Component({
  selector: 'app-edit-blog-entry-form',
  templateUrl: './edit-blog-entry-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MarkdownComponent,
  ],
  providers: [
    DatePipe,
  ],
})
export class EditBlogEntryFormComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly datePipe = inject(DatePipe);
  private readonly permissionsService = inject(PermissionsService);

  readonly scrollableElements = viewChildren<string, ElementRef<HTMLElement>>('scrollable', { read: ElementRef });

  readonly initialPost = input<Post>();
  readonly currentAuthor = input<Author | null>();
  readonly allCategories = input<Array<Category>>([]);
  readonly publish = output<PostRequest>();
  readonly canPublishSignal = toSignal(
    this.permissionsService.hasPermission$('write:blog'),
    { initialValue: false },
  );

  readonly cancelRoute = computed(() => {
    const initialPost = this.initialPost();
    return initialPost ? ['/apps/blog/entry', initialPost.slug] : ['/apps/blog'];
  });

  readonly editFormGroup = this.fb.group({
    title: ['', [Validators.required]],
    categories: [[] as Array<string>],
    publishDate: [this.datePipe.transform(new Date(), 'yyyy-MM-ddTHH:mm:ss') ?? '', [Validators.required]],
    contentMarkdown: [''],
  });

  private readonly isChangingAuthor = computed(() => {
    return !this.initialPost()?.author && !!this.currentAuthor();
  });

  readonly authorWarning = computed(() => {
    const isChangingAuthor = this.isChangingAuthor();
    const currentAuthor = this.currentAuthor();
    return isChangingAuthor && currentAuthor
      ? `Author is changing from '${this.initialPost()?.author?.username ?? '(null)'}' to '${currentAuthor.username}'.`
      : undefined;
  });

  readonly isMacOS = /macintosh|macinte|macppc|mac68k|macos/.test(globalThis.navigator.userAgent.toLowerCase());

  readonly contentSignal = toSignal(this.editFormGroup.controls.contentMarkdown.valueChanges);

  constructor() {
    effect(() => {
      const initialPost = this.initialPost();

      this.editFormGroup.reset({
        title: initialPost?.title ?? '',
        categories: initialPost?.categories.map(x => x.slug) ?? [],
        publishDate: this.datePipe.transform(initialPost?.datePublished ?? new Date(), 'yyyy-MM-ddTHH:mm:ss') ?? '',
        contentMarkdown: initialPost?.contentMarkdown ?? '',
      });
    });

    effect(onCleanup => {
      const scrollableElements = this.scrollableElements();

      const expectedScrollTops = new WeakMap<HTMLElement, number>();
      const scrollListener = (event: Event): void => {
        const scrolledElement = event.target as HTMLElement;
        const expectedScrollTop = expectedScrollTops.get(scrolledElement);

        if (expectedScrollTop !== undefined) {
          expectedScrollTops.delete(scrolledElement);
        }

        if (scrolledElement.scrollTop === expectedScrollTop) {
          return;
        }

        const sourceMaxScrollTop = scrolledElement.scrollHeight - scrolledElement.clientHeight;
        if (sourceMaxScrollTop <= 0) {
          return;
        }

        for (const { nativeElement } of scrollableElements) {
          if (nativeElement === scrolledElement) {
            continue;
          }

          const targetMaxScrollTop = Math.max(0, nativeElement.scrollHeight - nativeElement.clientHeight);
          const targetScrollTop = Math.min(
            targetMaxScrollTop,
            Math.max(0, Math.round(scrolledElement.scrollTop / sourceMaxScrollTop * targetMaxScrollTop)),
          );

          if (nativeElement.scrollTop === targetScrollTop) {
            continue;
          }

          expectedScrollTops.set(nativeElement, targetScrollTop);
          nativeElement.scrollTop = targetScrollTop;
        }
      };

      for (const ele of scrollableElements) {
        // eslint-disable-next-line unicorn/prefer-observer-apis -- TODO
        ele.nativeElement.addEventListener('scroll', scrollListener);
      }

      onCleanup(() => {
        for (const ele of scrollableElements) {
          ele.nativeElement.removeEventListener('scroll', scrollListener);
        }
      });
    });
  }

  onSubmit(): void {
    if (!this.canPublishSignal()) {
      return;
    }

    const raw = this.editFormGroup.getRawValue();

    const request: PostRequest = {
      title: raw.title,
      contentMarkdown: raw.contentMarkdown,
      filePath: this.initialPost()?.filePath ?? undefined,
      photosAlbumSlug: this.initialPost()?.photosAlbumSlug ?? undefined,
      author: this.isChangingAuthor() ? this.currentAuthor() ?? undefined : this.initialPost()?.author ?? undefined, // TODO: support multiple authors.
      datePublished: new Date(raw.publishDate),
      categories: this.allCategories().filter(c => raw.categories.includes(c.slug)).map(c => categorySchema.parse(c)),
    };

    this.publish.emit(request);
  }
}
