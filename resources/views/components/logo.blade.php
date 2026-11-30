@props(['size' => 'size-8'])
<span {{ $attributes->merge(['class' => "grid {$size} shrink-0 place-items-center rounded-full bg-brand-500 text-white"]) }} aria-hidden="true">
    <svg viewBox="0 0 24 24" class="size-[70%]" fill="none">
        <path d="M5 0.8 9.3 6C10.8 5.6 13.2 5.6 14.7 6L19 0.8 20 9.2 22 13 19.2 14.4 20.4 17.4 16.6 17.2 12 23 7.4 17.2 3.6 17.4 4.8 14.4 2 13 4 9.2Z" fill="currentColor"/>
        <path d="M5.4 3.4 8.3 6.8 5.4 8.9ZM18.6 3.4 15.7 6.8 18.6 8.9Z" fill="#247a81" opacity=".3"/>
        <path d="M9.4 15.4Q12 14.4 14.6 15.4L12 21.4Z" fill="#cdeef0"/>
        <path d="M6.6 11.3Q9 11 10.9 12.9Q8.4 13.9 6.6 11.3ZM17.4 11.3Q15 11 13.1 12.9Q15.6 13.9 17.4 11.3Z" fill="#247a81"/>
        <path d="M10.7 16.1H13.3L12 17.6Z" fill="#1f2937"/>
    </svg>
</span>
