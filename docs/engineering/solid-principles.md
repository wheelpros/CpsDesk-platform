# SOLID in CpsDesk

| Principle | Applied example | Verification |
|---|---|---|
| Single responsibility | Consent orchestrates a decision. The registry resolves a client. The repository writes a grant. | Changing a callback leaves grant storage alone. |
| Open and closed | A new approved profile extends the mapping. Authorization checks remain shared. | Run the same denial tests for each profile. |
| Liskov substitution | Two job adapters honor the same deduplication contract while they are running. Document restart differences. | Run common contract cases and separate durability checks. |
| Interface segregation | Grant validation needs a client lookup. It needs no method to create registrations. | Each consumer receives only the capabilities it uses. |
| Dependency inversion | Inject I/O collaborators such as ObjectStore at the service boundary. Keep pure decisions as ordinary functions. | Test a service without replacing its business rules. |

An abstraction needs a specific benefit such as isolating an external effect or allowing interchangeable implementations. Keep simple value transformations local.
