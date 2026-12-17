// The standard job openings (closed roles removed Dec 2026).
// The careers page shows these until jobs are saved in Careers admin, and
// Careers admin can load them into the database (Load standard openings).
// Each slug matches a page at /careers/<slug>/.
export const defaultJobs = [
    {
        id: "solar-sales-person",
        title: "Solar Sales Person",
        slug: "solar-sales-person",
        department: "Sales",
        location: "Thiruvalla & surrounding areas",
        type: "Full Time",
        experience: "Freshers & Experienced",
        salary: "₹20,000/mo + TA + Incentives",
        isUrgent: true,
        isActive: true
    },
    {
        id: "sales-executive",
        title: "Sales Executive",
        slug: "sales-executive",
        department: "Sales",
        location: "Kollam / Pathanamthitta",
        type: "Full Time",
        experience: "1-3 Years",
        salary: "Fixed Salary + High Incentives",
        isUrgent: false,
        isActive: true
    }
];
