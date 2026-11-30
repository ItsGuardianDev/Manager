@props(['size' => 'size-8'])
<span {{ $attributes->merge(['class' => "grid {$size} shrink-0 place-items-center rounded-full bg-brand-500 text-white"]) }} aria-hidden="true">
    <svg viewBox="0 0 24 24" class="size-[62%]" fill="none">
        <path d="M3.5 2.8 9 6.6l-1.6 5.8Z" fill="currentColor"/>
        <path d="M20.5 2.8 15 6.6l1.6 5.8Z" fill="currentColor"/>
        <path d="M7 7.6C9.4 6.6 14.6 6.6 17 7.6L19.4 13c0 4.2-3.2 7.4-7.4 8.6C7.8 20.4 4.6 17.2 4.6 13Z" fill="currentColor"/>
        <path d="M8.3 12.4c1-.9 2.2-.8 3 .2-1 .9-2.2.9-3-.2ZM15.7 12.4c-1-.9-2.2-.8-3 .2 1 .9 2.2.9 3-.2Z" fill="#247a81"/>
        <path d="M10.4 17.2h3.2l-1.6 1.8Z" fill="#1f2937"/>
    </svg>
</span>
