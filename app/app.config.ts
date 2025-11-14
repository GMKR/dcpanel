export default defineAppConfig({
  ui: {
    colors: {
      primary: "blue",
      secondary: "cyan",
      success: "green",
      warning: "amber",
      error: "red",
      info: "cyan",
      neutral: "slate",
    },
    form: {
      base: "space-y-3",
    },
    button: {
      defaultVariants: {
        size: "lg",
      },
    },
    input: {
      defaultVariants: {
        size: "lg",
      },
      slots: {
        root: "w-full",
      },
    },
    selectMenu: {
      defaultVariants: {
        size: "lg",
      },
      slots: {
        base: "w-full",
      },
    },
    toast: {
      slots: {
        wrapper: "break-all",
      },
    },
    inputMenu: {
      defaultVariants: {
        size: "lg",
      },
      slots: {
        base: "w-full",
      },
    },
    inputNumber: {
      defaultVariants: {
        size: "lg",
      },
      slots: {
        root: "w-full",
      },
    },
    textarea: {
      defaultVariants: {
        size: "lg",
      },
      slots: {
        root: "w-full",
      },
    },
  },
});
